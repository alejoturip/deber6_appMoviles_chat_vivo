import { Ionicons } from '@expo/vector-icons';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Conversation, hasUnread } from '../../domain/entities/Conversation';
import { Product } from '../../domain/entities/Product';
import { User } from '../../domain/entities/User';
import { useCases } from '../../config/container';
import { Avatar } from '../components/Avatar';
import { BrandMark } from '../components/BrandMark';
import { Button } from '../components/Button';
import { ConversationItem } from '../components/ConversationItem';
import { EmptyState } from '../components/EmptyState';
import { ProductCard } from '../components/ProductCard';
import { RoleBadge } from '../components/RoleBadge';
import { useAuth } from '../context/AuthContext';
import { colors, fonts, radius, shadow, type } from '../theme';
import { errorMessage, firstName } from '../utils';
import { NewProductModal } from './NewProductModal';

type Tab = 'products' | 'chats';

interface Props {
  user: User;
  onOpenChat: (conversation: Conversation) => void;
}

const byRecent = (a: Conversation, b: Conversation) =>
  (b.lastMessageAt ?? b.createdAt).localeCompare(a.lastMessageAt ?? a.createdAt);

export function HomeScreen({ user, onOpenChat }: Props) {
  const insets = useSafeAreaInsets();
  const { signOut } = useAuth();
  const isSeller = user.role === 'seller';

  const [tab, setTab] = useState<Tab>('products');
  const [products, setProducts] = useState<Product[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [openingId, setOpeningId] = useState<string | null>(null);
  const [showNew, setShowNew] = useState(false);

  const load = useCallback(async () => {
    try {
      setError(null);
      const [p, c] = await Promise.all([useCases.listProducts.execute(user), useCases.listConversations.execute(user)]);
      setProducts(p);
      setConversations(c);
    } catch (e) {
      setError(errorMessage(e));
    }
  }, [user]);

  useEffect(() => {
    load().finally(() => setLoading(false));
  }, [load]);

  // Tiempo real: la bandeja se reordena con cada cambio. Lo "nuevo" sale de la base
  // (último mensaje vs. mi última lectura), así se mantiene al cerrar y abrir la app.
  useEffect(() => {
    return useCases.subscribeToConversations.execute(user, (changed) => {
      setConversations((prev) => [changed, ...prev.filter((c) => c.id !== changed.id)].sort(byRecent));
    });
  }, [user]);

  const unreadCount = useMemo(() => conversations.filter((c) => hasUnread(c, user)).length, [conversations, user]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const openChat = (c: Conversation) => {
    // Se apaga el punto al momento; la base se actualiza al abrir el chat.
    const readField = user.id === c.sellerId ? 'sellerLastReadAt' : 'customerLastReadAt';
    const readNow = { ...c, [readField]: new Date().toISOString() };
    setConversations((prev) => prev.map((x) => (x.id === c.id ? readNow : x)));
    onOpenChat(c);
  };

  const ask = async (product: Product) => {
    setOpeningId(product.id);
    try {
      openChat(await useCases.openConversation.execute(user, product));
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setOpeningId(null);
    }
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) => p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q));
  }, [products, query]);

  const title = tab === 'chats' ? 'Conversaciones' : isSeller ? 'Mis productos' : 'Catálogo';
  const subtitle =
    tab === 'chats'
      ? isSeller
        ? 'Preguntas de tus clientes, en vivo'
        : 'Tus preguntas a los vendedores'
      : isSeller
        ? `${products.length} ${products.length === 1 ? 'producto publicado' : 'productos publicados'}`
        : 'Elige un producto y pregúntale al vendedor';

  const refresh = <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.pine} />;

  return (
    <View style={styles.flex}>
      <View style={[styles.header, { paddingTop: insets.top + 14 }]}>
        <View style={styles.topRow}>
          <Avatar name={user.name} size={40} />
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={styles.hello} numberOfLines={1}>
              Hola, {firstName(user.name)}
            </Text>
            <RoleBadge role={user.role} />
          </View>
          <BrandMark size={30} />
          <Pressable
            onPress={signOut}
            hitSlop={10}
            style={styles.iconButton}
            accessibilityRole="button"
            accessibilityLabel="Cerrar sesión"
          >
            <Ionicons name="log-out-outline" size={21} color={colors.ink} />
          </Pressable>
        </View>
        <View style={{ gap: 2 }}>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.subtitle}>{subtitle}</Text>
        </View>
        {tab === 'products' && !isSeller && (
          <View style={styles.search}>
            <Ionicons name="search" size={18} color={colors.muted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Buscar por nombre o descripción"
              placeholderTextColor="#9AA6A0"
              style={styles.searchInput}
              accessibilityLabel="Buscar productos"
            />
            {!!query && (
              <Pressable onPress={() => setQuery('')} hitSlop={8} accessibilityLabel="Limpiar búsqueda">
                <Ionicons name="close-circle" size={18} color={colors.muted} />
              </Pressable>
            )}
          </View>
        )}
        {error && (
          <View style={styles.error}>
            <Ionicons name="cloud-offline-outline" size={18} color={colors.danger} />
            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}
      </View>

      {loading ? (
        <ActivityIndicator style={{ marginTop: 60 }} color={colors.pine} size="large" />
      ) : tab === 'products' ? (
        <FlatList
          data={filtered}
          keyExtractor={(p) => p.id}
          contentContainerStyle={[styles.list, { paddingBottom: insets.bottom + 150 }]}
          refreshControl={refresh}
          ItemSeparatorComponent={() => <View style={{ height: 16 }} />}
          renderItem={({ item }) => (
            <ProductCard product={item} onAsk={isSeller ? undefined : () => ask(item)} busy={openingId === item.id} />
          )}
          ListEmptyComponent={
            isSeller ? (
              <EmptyState
                icon="cube-outline"
                title="Publica tu primer producto"
                subtitle="Los clientes lo verán en el catálogo y podrán escribirte desde ahí."
                action={<Button label="Publicar producto" icon="add" onPress={() => setShowNew(true)} style={{ marginTop: 12 }} />}
              />
            ) : query ? (
              <EmptyState icon="search-outline" title="Sin resultados" subtitle={`Nada coincide con "${query}". Prueba con otra palabra.`} />
            ) : (
              <EmptyState icon="storefront-outline" title="El catálogo está vacío" subtitle="Cuando un vendedor publique algo, aparecerá aquí." />
            )
          }
        />
      ) : (
        <FlatList
          data={conversations}
          keyExtractor={(c) => c.id}
          contentContainerStyle={{ paddingBottom: insets.bottom + 110, paddingTop: 4 }}
          refreshControl={refresh}
          ItemSeparatorComponent={() => <View style={styles.divider} />}
          renderItem={({ item }) => (
            <View>
              <ConversationItem conversation={item} me={user} onPress={() => openChat(item)} />
              {hasUnread(item, user) && <View style={styles.unreadDot} accessibilityLabel="Mensaje nuevo" />}
            </View>
          )}
          ListEmptyComponent={
            <EmptyState
              icon="chatbubbles-outline"
              title="Aún no hay conversaciones"
              subtitle={
                isSeller
                  ? 'Cuando un cliente pregunte por uno de tus productos, el chat aparecerá aquí al momento.'
                  : 'Entra al catálogo y toca "Preguntar" en el producto que te interesa.'
              }
              action={
                !isSeller ? (
                  <Button label="Ver catálogo" variant="secondary" onPress={() => setTab('products')} style={{ marginTop: 12 }} />
                ) : undefined
              }
            />
          }
        />
      )}

      {isSeller && tab === 'products' && products.length > 0 && (
        <Pressable
          onPress={() => setShowNew(true)}
          accessibilityRole="button"
          style={({ pressed }) => [styles.fab, { bottom: insets.bottom + 92 }, pressed && { opacity: 0.9 }]}
        >
          <Ionicons name="add" size={22} color={colors.ink} />
          <Text style={styles.fabText}>Publicar</Text>
        </Pressable>
      )}

      <View style={[styles.tabBar, { paddingBottom: insets.bottom + 8 }]} accessibilityRole="tablist">
        <TabItem
          active={tab === 'products'}
          icon={isSeller ? 'cube' : 'grid'}
          label={isSeller ? 'Productos' : 'Catálogo'}
          onPress={() => setTab('products')}
        />
        <TabItem
          active={tab === 'chats'}
          icon="chatbubbles"
          label="Chats"
          badge={unreadCount}
          onPress={() => setTab('chats')}
        />
      </View>

      {isSeller && (
        <NewProductModal
          visible={showNew}
          seller={user}
          onClose={() => setShowNew(false)}
          onCreated={(p) => {
            setProducts((prev) => [p, ...prev]);
            setShowNew(false);
          }}
        />
      )}
    </View>
  );
}

function TabItem({
  active,
  icon,
  label,
  badge,
  onPress,
}: {
  active: boolean;
  icon: 'cube' | 'grid' | 'chatbubbles';
  label: string;
  badge?: number;
  onPress: () => void;
}) {
  const color = active ? colors.pine : colors.muted;
  return (
    <Pressable
      onPress={onPress}
      style={styles.tabItem}
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      accessibilityLabel={badge ? `${label}, ${badge} nuevos` : label}
    >
      <View style={[styles.tabIcon, active && { backgroundColor: colors.pineSoft }]}>
        <Ionicons name={active ? icon : (`${icon}-outline` as const)} size={21} color={color} />
        {!!badge && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{badge}</Text>
          </View>
        )}
      </View>
      <Text style={[styles.tabLabel, { color }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, backgroundColor: colors.paper },
  header: { paddingHorizontal: 20, paddingBottom: 14, gap: 16 },
  topRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  hello: { ...type.bodyStrong, color: colors.ink },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadow.soft,
  },
  title: { ...type.title, color: colors.ink },
  subtitle: { ...type.body, color: colors.muted },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    paddingHorizontal: 14,
    height: 48,
  },
  searchInput: { flex: 1, fontFamily: fonts.regular, fontSize: 15, color: colors.ink, outlineStyle: 'none' } as never,
  error: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.dangerSoft,
    padding: 12,
    borderRadius: radius.sm,
  },
  errorText: { ...type.body, fontSize: 14, color: colors.danger, flex: 1 },
  list: { paddingHorizontal: 20, paddingTop: 4 },
  divider: { height: 1, backgroundColor: colors.line, marginLeft: 84 },
  unreadDot: {
    position: 'absolute',
    right: 20,
    bottom: 22,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.marigold,
  },
  fab: {
    position: 'absolute',
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.marigold,
    paddingHorizontal: 20,
    height: 52,
    borderRadius: radius.pill,
    boxShadow: '0px 10px 22px rgba(138, 90, 0, 0.28)',
  },
  fabText: { ...type.button, color: colors.ink },
  tabBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: colors.line,
    paddingTop: 8,
  },
  tabItem: { flex: 1, alignItems: 'center', gap: 3 },
  tabIcon: { width: 56, height: 30, borderRadius: 15, alignItems: 'center', justifyContent: 'center' },
  tabLabel: { ...type.small },
  badge: {
    position: 'absolute',
    top: -3,
    right: 8,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 4,
    backgroundColor: colors.marigold,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: { fontFamily: fonts.bold, fontSize: 10.5, color: colors.ink },
});
