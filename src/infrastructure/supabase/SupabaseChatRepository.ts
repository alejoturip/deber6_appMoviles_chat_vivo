import { DomainError } from '../../domain/errors';
import { Conversation } from '../../domain/entities/Conversation';
import { Message } from '../../domain/entities/Message';
import { Product } from '../../domain/entities/Product';
import { User } from '../../domain/entities/User';
import { ChatRepository, Unsubscribe } from '../../domain/repositories/ChatRepository';
import { supabase } from './client';
import {
  ConversationRow,
  MessageRow,
  toConversation,
  toMessage,
} from './mappers';

let channelCounter = 0;

export class SupabaseChatRepository implements ChatRepository {
  async getOrCreateConversation(customer: User, product: Product): Promise<Conversation> {
    const existing = await supabase
      .from('conversations')
      .select('*')
      .eq('product_id', product.id)
      .eq('customer_id', customer.id)
      .maybeSingle<ConversationRow>();
    if (existing.error) throw new DomainError(existing.error.message);
    if (existing.data) return toConversation(existing.data);

    const created = await supabase
      .from('conversations')
      .insert({
        product_id: product.id,
        product_name: product.name,
        customer_id: customer.id,
        customer_name: customer.name,
        seller_id: product.sellerId,
        seller_name: product.sellerName,
      })
      .select('*')
      .single<ConversationRow>();
    if (created.error || !created.data) {
      throw new DomainError(created.error?.message ?? 'No se pudo abrir la conversación.');
    }
    return toConversation(created.data);
  }

  async listConversations(user: User): Promise<Conversation[]> {
    const column = user.role === 'seller' ? 'seller_id' : 'customer_id';
    const { data, error } = await supabase
      .from('conversations')
      .select('*')
      .eq(column, user.id)
      .returns<ConversationRow[]>();
    if (error) throw new DomainError(error.message);
    return (data ?? []).map(toConversation);
  }

  async listMessages(conversationId: string): Promise<Message[]> {
    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true })
      .returns<MessageRow[]>();
    if (error) throw new DomainError(error.message);
    return (data ?? []).map(toMessage);
  }

  async sendMessage(conversation: Conversation, sender: User, text: string): Promise<Message> {
    const { data, error } = await supabase
      .from('messages')
      .insert({
        conversation_id: conversation.id,
        sender_id: sender.id,
        sender_name: sender.name,
        sender_role: sender.role,
        text,
      })
      .select('*')
      .single<MessageRow>();
    if (error || !data) throw new DomainError(error?.message ?? 'No se pudo enviar el mensaje.');
    // El resumen de la conversación (último mensaje, quién lo envió) lo actualiza
    // el trigger on_message_inserted de mejoras.sql.
    return toMessage(data);
  }

  async markAsRead(conversation: Conversation): Promise<void> {
    // Función de la base: solo mueve la columna de quien llama (auth.uid()).
    const { error } = await supabase.rpc('mark_conversation_read', { conversation: conversation.id });
    if (error) throw new DomainError(error.message);
  }

  // ---- Supabase Realtime (postgres_changes) ----
  subscribeToMessages(conversationId: string, onMessage: (message: Message) => void): Unsubscribe {
    const channel = supabase
      .channel(`messages:${conversationId}:${++channelCounter}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload) => onMessage(toMessage(payload.new as MessageRow)),
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }

  subscribeToConversations(user: User, onChange: (conversation: Conversation) => void): Unsubscribe {
    const column = user.role === 'seller' ? 'seller_id' : 'customer_id';
    const channel = supabase
      .channel(`conversations:${user.id}:${++channelCounter}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'conversations', filter: `${column}=eq.${user.id}` },
        (payload) => {
          if (payload.eventType !== 'DELETE') onChange(toConversation(payload.new as ConversationRow));
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }
}
