import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Conversation } from '../../domain/entities/Conversation';
import { User } from '../../domain/entities/User';
import { colors, type } from '../theme';
import { formatShortDate } from '../utils';
import { Avatar } from './Avatar';

export const otherPartyName = (c: Conversation, me: User) => (me.role === 'seller' ? c.customerName : c.sellerName);

export function ConversationItem({
  conversation,
  me,
  onPress,
}: {
  conversation: Conversation;
  me: User;
  onPress: () => void;
}) {
  const name = otherPartyName(conversation, me);
  const when = conversation.lastMessageAt ?? conversation.createdAt;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.item, pressed && { backgroundColor: colors.pineSoft }]}
    >
      <Avatar name={name} size={50} />
      <View style={styles.content}>
        <View style={styles.row}>
          <Text style={styles.name} numberOfLines={1}>
            {name}
          </Text>
          <Text style={styles.time}>{formatShortDate(when)}</Text>
        </View>
        <View style={styles.productRow}>
          <Ionicons name="pricetag-outline" size={13} color={colors.pine} />
          <Text style={styles.product} numberOfLines={1}>
            {conversation.productName}
          </Text>
        </View>
        <Text style={styles.last} numberOfLines={1}>
          {conversation.lastMessage ?? 'Sin mensajes todavía'}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  item: { flexDirection: 'row', gap: 14, alignItems: 'center', paddingVertical: 14, paddingHorizontal: 20 },
  content: { flex: 1, gap: 2 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 },
  name: { ...type.bodyStrong, color: colors.ink, flex: 1 },
  time: { ...type.small, color: colors.muted },
  productRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  product: { ...type.small, color: colors.pine, flex: 1 },
  last: { ...type.body, fontSize: 14, color: colors.muted },
});
