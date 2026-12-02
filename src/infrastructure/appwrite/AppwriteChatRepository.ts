import { ID, Permission, Query, Role } from 'react-native-appwrite';
import { DomainError } from '../../domain/errors';
import { Conversation } from '../../domain/entities/Conversation';
import { Message } from '../../domain/entities/Message';
import { Product } from '../../domain/entities/Product';
import { User } from '../../domain/entities/User';
import { ChatRepository, Unsubscribe } from '../../domain/repositories/ChatRepository';
import { client, collectionChannel, databases, ids } from './client';
import {
  ConversationDoc,
  MessageDoc,
  toConversation,
  toMessage,
} from './mappers';

const fail = (e: unknown, fallback: string): never => {
  throw new DomainError(e instanceof Error ? e.message : fallback);
};

const later = (a: string | null, b: string) => (a && a > b ? a : b);

// Permisos por documento: desde el cliente solo se puede dar acceso a uno mismo.
// La función appwrite/functions/permisos-chat agrega a la otra persona en cuanto
// se crea el documento, así nadie más puede leer la conversación.
const own = (user: User) => [Permission.read(Role.user(user.id)), Permission.update(Role.user(user.id))];

export class AppwriteChatRepository implements ChatRepository {
  async getOrCreateConversation(customer: User, product: Product): Promise<Conversation> {
    try {
      const found = await databases.listDocuments<ConversationDoc>({
        databaseId: ids.database,
        collectionId: ids.conversations,
        queries: [
          Query.equal('productId', product.id),
          Query.equal('customerId', customer.id),
          Query.limit(1),
        ],
      });
      if (found.documents.length > 0) return toConversation(found.documents[0]);

      const doc = await databases.createDocument<ConversationDoc>({
        databaseId: ids.database,
        collectionId: ids.conversations,
        documentId: ID.unique(),
        data: {
          productId: product.id,
          productName: product.name,
          customerId: customer.id,
          customerName: customer.name,
          sellerId: product.sellerId,
          sellerName: product.sellerName,
          lastMessage: null,
          lastMessageAt: null,
          lastSenderId: null,
          customerLastReadAt: null,
          sellerLastReadAt: null,
        },
        permissions: own(customer),
      });
      return toConversation(doc);
    } catch (e) {
      return fail(e, 'No se pudo abrir la conversación.');
    }
  }

  async listConversations(user: User): Promise<Conversation[]> {
    const field = user.role === 'seller' ? 'sellerId' : 'customerId';
    try {
      const res = await databases.listDocuments<ConversationDoc>({
        databaseId: ids.database,
        collectionId: ids.conversations,
        queries: [Query.equal(field, user.id), Query.limit(100)],
      });
      return res.documents.map(toConversation);
    } catch (e) {
      return fail(e, 'No se pudieron cargar las conversaciones.');
    }
  }

  async listMessages(conversationId: string): Promise<Message[]> {
    try {
      const res = await databases.listDocuments<MessageDoc>({
        databaseId: ids.database,
        collectionId: ids.messages,
        queries: [Query.equal('conversationId', conversationId), Query.orderAsc('$createdAt'), Query.limit(200)],
      });
      return res.documents.map(toMessage);
    } catch (e) {
      return fail(e, 'No se pudieron cargar los mensajes.');
    }
  }

  async sendMessage(conversation: Conversation, sender: User, text: string): Promise<Message> {
    try {
      const doc = await databases.createDocument<MessageDoc>({
        databaseId: ids.database,
        collectionId: ids.messages,
        documentId: ID.unique(),
        data: {
          conversationId: conversation.id,
          senderId: sender.id,
          senderName: sender.name,
          senderRole: sender.role,
          text,
        },
        permissions: [Permission.read(Role.user(sender.id))],
      });
      const readField = sender.id === conversation.sellerId ? 'sellerLastReadAt' : 'customerLastReadAt';
      await databases.updateDocument({
        databaseId: ids.database,
        collectionId: ids.conversations,
        documentId: conversation.id,
        data: { lastMessage: text, lastMessageAt: doc.$createdAt, lastSenderId: sender.id, [readField]: doc.$createdAt },
      });
      return toMessage(doc);
    } catch (e) {
      return fail(e, 'No se pudo enviar el mensaje.');
    }
  }

  async markAsRead(conversation: Conversation, reader: User): Promise<void> {
    try {
      // Se lee el documento actual para no quedar "antes" del último mensaje si
      // el reloj del teléfono va atrasado respecto al servidor.
      const current = await databases.getDocument<ConversationDoc>({
        databaseId: ids.database,
        collectionId: ids.conversations,
        documentId: conversation.id,
      });
      const readField = reader.id === current.sellerId ? 'sellerLastReadAt' : 'customerLastReadAt';
      await databases.updateDocument({
        databaseId: ids.database,
        collectionId: ids.conversations,
        documentId: conversation.id,
        data: { [readField]: later(current.lastMessageAt, new Date().toISOString()) },
      });
    } catch (e) {
      fail(e, 'No se pudo marcar como leído.');
    }
  }

  // ---- Appwrite Realtime ----
  subscribeToMessages(conversationId: string, onMessage: (message: Message) => void): Unsubscribe {
    return client.subscribe<MessageDoc>(collectionChannel(ids.messages), (event) => {
      // La otra persona recibe el mensaje como "update": es cuando la función
      // le da permiso de lectura. La pantalla descarta repetidos por id.
      const relevant = event.events.some((name) => name.endsWith('.create') || name.endsWith('.update'));
      if (relevant && event.payload.conversationId === conversationId) {
        onMessage(toMessage(event.payload));
      }
    });
  }

  subscribeToConversations(user: User, onChange: (conversation: Conversation) => void): Unsubscribe {
    return client.subscribe<ConversationDoc>(collectionChannel(ids.conversations), (event) => {
      const doc = event.payload;
      const mine = user.role === 'seller' ? doc.sellerId === user.id : doc.customerId === user.id;
      if (mine) onChange(toConversation(doc));
    });
  }
}
