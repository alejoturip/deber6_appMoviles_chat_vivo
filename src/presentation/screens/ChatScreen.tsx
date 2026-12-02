import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { ComponentRef, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Conversation, seenByOther } from '../../domain/entities/Conversation';
import { Message } from '../../domain/entities/Message';
import { User } from '../../domain/entities/User';
import { useCases } from '../../config/container';
import { Avatar } from '../components/Avatar';
import { otherPartyName } from '../components/ConversationItem';
import { DaySeparator, MessageBubble, TypingBubble } from '../components/MessageBubble';
import { colors, fonts, radius, type } from '../theme';
import { errorMessage, formatDayLabel } from '../utils';

interface Props {
  user: User;
  conversation: Conversation;
  onBack: () => void;
}

type Row = { kind: 'day'; id: string; label: string } | { kind: 'msg'; id: string; message: Message; grouped: boolean };

// Cada cuánto se repite "estoy escribiendo" y cuándo se da por terminado.
const TYPING_IDLE_MS = 2500;
const TYPING_EXPIRES_MS = 6000;

const QUICK_QUESTIONS = ['¿Sigue disponible?', '¿Hacen envíos?', '¿Tiene garantía?', '¿Acepta transferencia?'];

export function ChatScreen({ user, conversation: initial, onBack }: Props) {
  const insets = useSafeAreaInsets();
  const listRef = useRef<FlatList<Row>>(null);
  const inputRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // La conversación cambia en vivo: así se ve cuándo la otra persona leyó.
  const [conversation, setConversation] = useState(initial);
  const [otherTyping, setOtherTyping] = useState(false);
  const typingRef = useRef<{ setTyping: (t: boolean) => void; leave: () => void } | null>(null);
  const idleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const expireTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const iAmTyping = useRef(false);

  const markRead = useCallback(() => {
    useCases.markConversationRead.execute(initial, user).catch(() => undefined);
  }, [initial, user]);

  // Un mensaje puede llegar dos veces (respuesta del envío y evento realtime): se filtra por id.
  const addMessage = useCallback((incoming: Message) => {
    setMessages((prev) => (prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]));
  }, []);

  useEffect(() => {
    let active = true;
    useCases.getMessages
      .execute(conversation.id)
      .then((list) => active && setMessages(list))
      .catch((e) => active && setError(errorMessage(e)))
      .finally(() => active && setLoading(false));

    markRead();

    const unsubscribe = useCases.subscribeToMessages.execute(initial.id, (m) => {
      addMessage(m);
      if (m.senderId !== user.id) {
        // Si el chat está abierto, lo que llega ya se leyó.
        setOtherTyping(false);
        markRead();
        if (Platform.OS !== 'web') void Haptics.selectionAsync();
      }
    });
    const stopConversation = useCases.subscribeToConversations.execute(user, (changed) => {
      if (changed.id === initial.id) setConversation(changed);
    });
    return () => {
      active = false;
      unsubscribe();
      stopConversation();
    };
  }, [initial.id, addMessage, user, markRead]);

  // "Escribiendo..." de la otra persona. Si deja de llegar señal, se apaga solo.
  useEffect(() => {
    const session = useCases.joinTyping.execute(initial, user, (typing) => {
      if (expireTimer.current) clearTimeout(expireTimer.current);
      setOtherTyping(typing);
      if (typing) expireTimer.current = setTimeout(() => setOtherTyping(false), TYPING_EXPIRES_MS);
    });
    typingRef.current = session;
    return () => {
      if (idleTimer.current) clearTimeout(idleTimer.current);
      if (expireTimer.current) clearTimeout(expireTimer.current);
      session.leave();
      typingRef.current = null;
    };
  }, [initial, user]);

  const stopTyping = () => {
    if (idleTimer.current) clearTimeout(idleTimer.current);
    if (iAmTyping.current) typingRef.current?.setTyping(false);
    iAmTyping.current = false;
  };

  const onChangeText = (value: string) => {
    setText(value);
    if (!value.trim()) return stopTyping();
    if (!iAmTyping.current) {
      iAmTyping.current = true;
      typingRef.current?.setTyping(true);
    }
    if (idleTimer.current) clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(stopTyping, TYPING_IDLE_MS);
  };

  // Separadores por día y agrupación de mensajes seguidos del mismo autor
  const rows = useMemo<Row[]>(() => {
    const out: Row[] = [];
    let lastDay = '';
    messages.forEach((m, i) => {
      const day = new Date(m.createdAt).toDateString();
      if (day !== lastDay) {
        out.push({ kind: 'day', id: `day-${day}`, label: formatDayLabel(m.createdAt) });
        lastDay = day;
      }
      const prev = messages[i - 1];
      const grouped = !!prev && prev.senderId === m.senderId && new Date(prev.createdAt).toDateString() === day;
      out.push({ kind: 'msg', id: m.id, message: m, grouped });
    });
    return out;
  }, [messages]);

  const send = async (value = text) => {
    if (!value.trim() || sending) return;
    setSending(true);
    setError(null);
    setText('');
    stopTyping();
    try {
      addMessage(await useCases.sendMessage.execute(conversation, user, value));
      if (Platform.OS !== 'web') void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    } catch (e) {
      setText(value);
      setError(errorMessage(e));
    } finally {
      setSending(false);
    }
  };

  const name = otherPartyName(conversation, user);
  const canSend = text.trim().length > 0 && !sending;
  const showQuick = user.role === 'customer' && !loading && messages.length === 0;

  return (
    <KeyboardAvoidingView style={styles.flex} behavior="padding">
      <View style={[styles.header, { paddingTop: insets.top + 6 }]}>
        <View style={styles.headerRow}>
          <Pressable onPress={onBack} hitSlop={10} style={styles.back} accessibilityRole="button" accessibilityLabel="Volver">
            <Ionicons name="chevron-back" size={24} color={colors.ink} />
          </Pressable>
          <Avatar name={name} size={40} />
          <View style={{ flex: 1 }}>
            <Text style={styles.name} numberOfLines={1}>
              {name}
            </Text>
            <View style={styles.liveRow}>
              <View style={styles.liveDot} />
              {otherTyping ? (
                <Text style={[styles.liveText, styles.typingText]}>escribiendo...</Text>
              ) : (
                <Text style={styles.liveText}>{user.role === 'customer' ? 'Vendedor' : 'Cliente'} · chat en vivo</Text>
              )}
            </View>
          </View>
        </View>
        <View style={styles.productStrip}>
          <Ionicons name="pricetag" size={14} color={colors.pine} />
          <Text style={styles.productText} numberOfLines={1}>
            Consulta sobre <Text style={{ fontFamily: fonts.semibold, color: colors.ink }}>{conversation.productName}</Text>
          </Text>
        </View>
      </View>

      {loading ? (
        <ActivityIndicator style={{ marginTop: 60 }} color={colors.pine} size="large" />
      ) : (
        <FlatList
          ref={listRef}
          data={rows}
          keyExtractor={(r) => r.id}
          contentContainerStyle={styles.messages}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          renderItem={({ item }) =>
            item.kind === 'day' ? (
              <DaySeparator label={item.label} />
            ) : (
              <MessageBubble
                message={item.message}
                mine={item.message.senderId === user.id}
                grouped={item.grouped}
                seen={item.message.senderId === user.id && seenByOther(conversation, user, item.message.createdAt)}
              />
            )
          }
          ListFooterComponent={otherTyping ? <TypingBubble name={name.split(' ')[0]} /> : undefined}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyTitle}>
                {user.role === 'customer' ? `Escríbele a ${name.split(' ')[0]}` : 'Todavía no hay mensajes'}
              </Text>
              <Text style={styles.emptyText}>
                {user.role === 'customer'
                  ? 'Tu mensaje le llega al instante. Puedes empezar con una de estas preguntas.'
                  : 'Cuando el cliente escriba, lo verás aquí sin recargar.'}
              </Text>
            </View>
          }
        />
      )}

      {showQuick && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={styles.quick}>
          {QUICK_QUESTIONS.map((q) => (
            <Pressable key={q} onPress={() => send(q)} style={({ pressed }) => [styles.chip, pressed && { opacity: 0.8 }]}>
              <Text style={styles.chipText}>{q}</Text>
            </Pressable>
          ))}
        </ScrollView>
      )}

      {error && (
        <View style={styles.error}>
          <Ionicons name="alert-circle" size={16} color={colors.danger} />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      <View style={[styles.composer, { paddingBottom: insets.bottom + 10 }]}>
        <TextInput
          value={text}
          onChangeText={onChangeText}
          placeholder="Escribe tu mensaje"
          placeholderTextColor="#9AA6A0"
          style={styles.input}
          multiline
          maxLength={1000}
          accessibilityLabel="Mensaje"
          ref={inputRef}
          // Enter envía (en web Shift+Enter hace salto de línea)
          {...(Platform.OS === 'web' ? { blurOnSubmit: true } : { submitBehavior: 'submit' as const })}
          returnKeyType="send"
          onSubmitEditing={() => {
            void send();
            if (Platform.OS === 'web') setTimeout(() => inputRef.current?.focus(), 10);
          }}
        />
        <Pressable
          onPress={() => send()}
          disabled={!canSend}
          accessibilityRole="button"
          accessibilityLabel="Enviar"
          style={[styles.send, !canSend && { backgroundColor: '#B7C7BE' }]}
        >
          {sending ? <ActivityIndicator color={colors.white} size="small" /> : <Ionicons name="arrow-up" size={21} color={colors.white} />}
        </Pressable>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.paper },
  header: { backgroundColor: colors.surface, borderBottomWidth: 1, borderBottomColor: colors.line },
  headerRow: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 10, paddingBottom: 10 },
  back: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  name: { ...type.bodyStrong, fontSize: 16, color: colors.ink },
  liveRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  liveDot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.success },
  liveText: { ...type.small, color: colors.muted },
  typingText: { color: colors.pine, fontFamily: fonts.semibold },
  productStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.marigoldSoft,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  productText: { ...type.small, color: colors.muted, flex: 1 },
  messages: { paddingHorizontal: 14, paddingBottom: 12, flexGrow: 1 },
  empty: { alignItems: 'center', paddingTop: 56, paddingHorizontal: 32, gap: 6 },
  emptyTitle: { ...type.h2, color: colors.ink, textAlign: 'center' },
  emptyText: { ...type.body, color: colors.muted, textAlign: 'center', maxWidth: 300 },
  quick: { paddingHorizontal: 14, paddingBottom: 10, gap: 8 },
  chip: {
    backgroundColor: colors.surface,
    borderWidth: 1.5,
    borderColor: colors.pine,
    borderRadius: radius.pill,
    paddingHorizontal: 14,
    height: 38,
    justifyContent: 'center',
  },
  chipText: { ...type.label, color: colors.pine },
  error: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.dangerSoft, paddingHorizontal: 16, paddingVertical: 8 },
  errorText: { ...type.small, color: colors.danger, flex: 1 },
  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    paddingHorizontal: 12,
    paddingTop: 10,
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.line,
  },
  input: {
    flex: 1,
    maxHeight: 120,
    minHeight: 46,
    backgroundColor: colors.paper,
    borderRadius: 23,
    paddingHorizontal: 18,
    paddingTop: 13,
    paddingBottom: 13,
    fontFamily: fonts.regular,
    fontSize: 15,
    color: colors.ink,
    outlineStyle: 'none',
  } as never,
  send: { width: 46, height: 46, borderRadius: radius.pill, backgroundColor: colors.pine, alignItems: 'center', justifyContent: 'center' },
});
