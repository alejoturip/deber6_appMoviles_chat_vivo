import { Conversation } from '../entities/Conversation';
import { Message } from '../entities/Message';
import { Product } from '../entities/Product';
import { User } from '../entities/User';

export type Unsubscribe = () => void;

// Puerto del chat. El tiempo real forma parte del contrato (subscribe*),
// así la capa de aplicación no sabe si detrás hay Supabase Realtime o Appwrite.
export interface ChatRepository {
  getOrCreateConversation(customer: User, product: Product): Promise<Conversation>;
  listConversations(user: User): Promise<Conversation[]>;
  listMessages(conversationId: string): Promise<Message[]>;
  sendMessage(conversation: Conversation, sender: User, text: string): Promise<Message>;
  markAsRead(conversation: Conversation, reader: User): Promise<void>;

  subscribeToMessages(conversationId: string, onMessage: (message: Message) => void): Unsubscribe;
  subscribeToConversations(user: User, onChange: (conversation: Conversation) => void): Unsubscribe;
}
