import { Conversation } from '../../domain/entities/Conversation';
import { Message } from '../../domain/entities/Message';
import { Product } from '../../domain/entities/Product';
import { User, UserRole } from '../../domain/entities/User';

// Filas tal como vienen de Postgres (snake_case).
export interface ProfileRow {
  id: string;
  name: string;
  role: UserRole;
}
export interface ProductRow {
  id: string;
  seller_id: string;
  seller_name: string;
  name: string;
  description: string;
  price: number | string;
  image_url: string | null;
  created_at: string;
}
export interface ConversationRow {
  id: string;
  product_id: string;
  product_name: string;
  customer_id: string;
  customer_name: string;
  seller_id: string;
  seller_name: string;
  last_message: string | null;
  last_message_at: string | null;
  last_sender_id: string | null;
  customer_last_read_at: string | null;
  seller_last_read_at: string | null;
  created_at: string;
}
export interface MessageRow {
  id: string;
  conversation_id: string;
  sender_id: string;
  sender_name: string;
  sender_role: UserRole;
  text: string;
  created_at: string;
}

export const toUser = (profile: ProfileRow, email: string): User => ({
  id: profile.id,
  name: profile.name,
  email,
  role: profile.role,
});

export const toProduct = (r: ProductRow): Product => ({
  id: r.id,
  sellerId: r.seller_id,
  sellerName: r.seller_name,
  name: r.name,
  description: r.description,
  price: Number(r.price),
  imageUrl: r.image_url,
  createdAt: r.created_at,
});

export const toConversation = (r: ConversationRow): Conversation => ({
  id: r.id,
  productId: r.product_id,
  productName: r.product_name,
  customerId: r.customer_id,
  customerName: r.customer_name,
  sellerId: r.seller_id,
  sellerName: r.seller_name,
  lastMessage: r.last_message,
  lastMessageAt: r.last_message_at,
  lastSenderId: r.last_sender_id ?? null,
  customerLastReadAt: r.customer_last_read_at ?? null,
  sellerLastReadAt: r.seller_last_read_at ?? null,
  createdAt: r.created_at,
});

export const toMessage = (r: MessageRow): Message => ({
  id: r.id,
  conversationId: r.conversation_id,
  senderId: r.sender_id,
  senderName: r.sender_name,
  senderRole: r.sender_role,
  text: r.text,
  createdAt: r.created_at,
});
