import { User } from './User';

export interface Conversation {
  id: string;
  productId: string;
  productName: string;
  customerId: string;
  customerName: string;
  sellerId: string;
  sellerName: string;
  lastMessage: string | null;
  lastMessageAt: string | null;
  lastSenderId: string | null;
  // Hasta cuándo leyó cada participante. Se guarda en la base, no en memoria.
  customerLastReadAt: string | null;
  sellerLastReadAt: string | null;
  createdAt: string;
}

export const isParticipant = (c: Conversation, user: User) => user.id === c.customerId || user.id === c.sellerId;

const myLastReadAt = (c: Conversation, user: User) =>
  user.id === c.sellerId ? c.sellerLastReadAt : c.customerLastReadAt;

const otherLastReadAt = (c: Conversation, user: User) =>
  user.id === c.sellerId ? c.customerLastReadAt : c.sellerLastReadAt;

// Hay algo nuevo si el último mensaje es de la otra persona y llegó después de mi última lectura.
export function hasUnread(c: Conversation, user: User): boolean {
  if (!c.lastMessageAt || !c.lastSenderId || c.lastSenderId === user.id) return false;
  const readAt = myLastReadAt(c, user);
  return !readAt || new Date(readAt).getTime() < new Date(c.lastMessageAt).getTime();
}

// Un mensaje mío está "visto" si la otra persona leyó la conversación después de que lo envié.
export function seenByOther(c: Conversation, user: User, messageCreatedAt: string): boolean {
  const readAt = otherLastReadAt(c, user);
  return !!readAt && new Date(readAt).getTime() >= new Date(messageCreatedAt).getTime();
}
