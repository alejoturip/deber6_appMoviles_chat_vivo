import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, Text, View } from 'react-native';
import { Message } from '../../domain/entities/Message';
import { colors, fonts, type } from '../theme';
import { formatTime } from '../utils';

interface Props {
  message: Message;
  mine: boolean;
  grouped: boolean; // el anterior es del mismo autor: menos espacio y sin "cola"
  seen?: boolean; // solo en mis mensajes: la otra persona ya lo leyó
}

export function MessageBubble({ message, mine, grouped, seen = false }: Props) {
  return (
    <View style={[styles.row, mine ? styles.rowMine : styles.rowOther, { marginTop: grouped ? 2 : 10 }]}>
      <View
        style={[
          styles.bubble,
          mine ? styles.mine : styles.other,
          !grouped && (mine ? { borderTopRightRadius: 6 } : { borderTopLeftRadius: 6 }),
        ]}
      >
        <Text style={[styles.text, { color: mine ? colors.white : colors.ink }]}>{message.text}</Text>
        <View style={styles.meta}>
          <Text style={[styles.time, { color: mine ? colors.onDark : colors.muted }]}>{formatTime(message.createdAt)}</Text>
          {mine && (
            <Ionicons
              name={seen ? 'checkmark-done' : 'checkmark'}
              size={15}
              color={seen ? colors.marigold : colors.onDark}
              accessibilityLabel={seen ? 'Visto' : 'Enviado'}
            />
          )}
        </View>
      </View>
    </View>
  );
}

// Burbuja de "escribiendo..." de la otra persona. Es estática a propósito:
// la app solo anima la vista previa del login.
export function TypingBubble({ name }: { name: string }) {
  return (
    <View style={[styles.row, styles.rowOther, { marginTop: 10 }]} accessibilityLiveRegion="polite">
      <View style={[styles.bubble, styles.other, styles.typing]}>
        <View style={styles.dots}>
          {[0.35, 0.6, 0.85].map((o) => (
            <View key={o} style={[styles.dot, { opacity: o }]} />
          ))}
        </View>
        <Text style={styles.typingText}>{name} está escribiendo</Text>
      </View>
    </View>
  );
}

export function DaySeparator({ label }: { label: string }) {
  return (
    <View style={styles.dayWrap}>
      <Text style={styles.day}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  rowMine: { justifyContent: 'flex-end' },
  rowOther: { justifyContent: 'flex-start' },
  bubble: { maxWidth: '82%', paddingHorizontal: 14, paddingTop: 9, paddingBottom: 7, borderRadius: 20 },
  mine: { backgroundColor: colors.pine },
  other: { backgroundColor: colors.surface, boxShadow: '0px 1px 2px rgba(18, 52, 42, 0.08)' },
  text: { ...type.body },
  meta: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-end', gap: 4, marginTop: 3 },
  time: { fontFamily: fonts.medium, fontSize: 11 },
  typing: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10, borderTopLeftRadius: 6 },
  dots: { flexDirection: 'row', gap: 4 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.pine },
  typingText: { ...type.small, color: colors.muted },
  dayWrap: { alignItems: 'center', marginTop: 18, marginBottom: 6 },
  day: {
    ...type.small,
    color: colors.muted,
    backgroundColor: '#E8EDE9',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 999,
    overflow: 'hidden',
    textTransform: 'capitalize',
  },
});
