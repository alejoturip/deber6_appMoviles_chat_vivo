import { Conversation } from '../../domain/entities/Conversation';
import { Message } from '../../domain/entities/Message';
import { Product } from '../../domain/entities/Product';
import { Models } from 'react-native-appwrite';
import { UserRole } from '../../domain/entities/User';

// Documentos de Appwrite (camelCase + campos $ del sistema).
type BaseDoc = Models.Document;
export interface ProductDoc extends BaseDoc {
  sellerId: string;
  sellerName: string;
  name: string;
  description: string;
  price: number;
  imageUrl: string | null;
}
export interface ConversationDoc extends BaseDoc {
  productId: string;
  productName: string;
  customerId: string;
  customerName: string;
  sellerId: string;
  sellerName: string;
  lastMessage: string | null;
  lastMessageAt: string | null;
  lastSenderId: string | null;
  customerLastReadAt: string | null;
  sellerLastReadAt: string | null;
}
export interface MessageDoc extends BaseDoc {
  conversationId: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  text: string;
}
export interface TypingDoc extends BaseDoc {
  conversationId: string;
  userId: string;
  typing: boolean;
}

export const toProduct = (d: ProductDoc): Product => ({
  id: d.$id,
  sellerId: d.sellerId,
  sellerName: d.sellerName,
  name: d.name,
  description: d.description,
  price: d.price,
  imageUrl: d.imageUrl ?? null,
  createdAt: d.$createdAt,
});

export const toConversation = (d: ConversationDoc): Conversation => ({
  id: d.$id,
  productId: d.productId,
  productName: d.productName,
  customerId: d.customerId,
  customerName: d.customerName,
  sellerId: d.sellerId,
  sellerName: d.sellerName,
  lastMessage: d.lastMessage ?? null,
  lastMessageAt: d.lastMessageAt ?? null,
  lastSenderId: d.lastSenderId ?? null,
  customerLastReadAt: d.customerLastReadAt ?? null,
  sellerLastReadAt: d.sellerLastReadAt ?? null,
  createdAt: d.$createdAt,
});

export const toMessage = (d: MessageDoc): Message => ({
  id: d.$id,
  conversationId: d.conversationId,
  senderId: d.senderId,
  senderName: d.senderName,
  senderRole: d.senderRole,
  text: d.text,
  createdAt: d.$createdAt,
});
