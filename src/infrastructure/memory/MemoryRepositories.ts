// Adaptador en memoria: sirve para probar los casos de uso sin ninguna base de datos.
import { Conversation } from '../../domain/entities/Conversation';
import { Message } from '../../domain/entities/Message';
import { NewProduct, Product } from '../../domain/entities/Product';
import { User } from '../../domain/entities/User';
import { AuthError } from '../../domain/errors';
import { AuthRepository, SignUpData } from '../../domain/repositories/AuthRepository';
import { ChatRepository, Unsubscribe } from '../../domain/repositories/ChatRepository';
import { ImageStorage, LocalImage } from '../../domain/repositories/ImageStorage';
import { ProductRepository } from '../../domain/repositories/ProductRepository';
import { TypingRepository, TypingSession } from '../../domain/repositories/TypingRepository';

let seq = 0;
const nextId = () => `id-${++seq}`;
const now = () => new Date(Date.now() + seq).toISOString();

export class MemoryAuthRepository implements AuthRepository {
  private accounts = new Map<string, { user: User; password: string }>();
  private current: User | null = null;

  async signUp(data: SignUpData): Promise<User> {
    if (this.accounts.has(data.email)) throw new AuthError('El correo ya está registrado.');
    const user: User = { id: nextId(), name: data.name, email: data.email, role: data.role };
    this.accounts.set(data.email, { user, password: data.password });
    this.current = user;
    return user;
  }
  async signIn(email: string, password: string): Promise<User> {
    const acc = this.accounts.get(email);
    if (!acc || acc.password !== password) throw new AuthError('Correo o contraseña incorrectos.');
    this.current = acc.user;
    return acc.user;
  }
  async signOut(): Promise<void> {
    this.current = null;
  }
  async getCurrentUser(): Promise<User | null> {
    return this.current;
  }
}

export class MemoryProductRepository implements ProductRepository {
  private items: Product[] = [];
  async list() {
    return [...this.items];
  }
  async listBySeller(sellerId: string) {
    return this.items.filter((p) => p.sellerId === sellerId);
  }
  async create(seller: User, data: NewProduct) {
    const product: Product = { id: nextId(), sellerId: seller.id, sellerName: seller.name, createdAt: now(), ...data };
    this.items.push(product);
    return product;
  }
}

export class MemoryChatRepository implements ChatRepository {
  private conversations: Conversation[] = [];
  private messages: Message[] = [];
  private messageListeners = new Set<(m: Message) => void>();
  private conversationListeners = new Set<(c: Conversation) => void>();

  async getOrCreateConversation(customer: User, product: Product) {
    const found = this.conversations.find((c) => c.productId === product.id && c.customerId === customer.id);
    if (found) return found;
    const conversation: Conversation = {
      id: nextId(),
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
      createdAt: now(),
    };
    this.conversations.push(conversation);
    return conversation;
  }
  async listConversations(user: User) {
    return this.conversations.filter((c) => c.customerId === user.id || c.sellerId === user.id);
  }
  async listMessages(conversationId: string) {
    return this.messages.filter((m) => m.conversationId === conversationId);
  }
  async sendMessage(conversation: Conversation, sender: User, text: string) {
    const message: Message = {
      id: nextId(),
      conversationId: conversation.id,
      senderId: sender.id,
      senderName: sender.name,
      senderRole: sender.role,
      text,
      createdAt: now(),
    };
    this.messages.push(message);
    const updated = this.conversations.find((c) => c.id === conversation.id);
    if (updated) {
      updated.lastMessage = text;
      updated.lastMessageAt = message.createdAt;
      updated.lastSenderId = sender.id;
      if (sender.id === updated.sellerId) updated.sellerLastReadAt = message.createdAt;
      else updated.customerLastReadAt = message.createdAt;
      this.conversationListeners.forEach((fn) => fn({ ...updated }));
    }
    this.messageListeners.forEach((fn) => fn(message));
    return message;
  }
  async markAsRead(conversation: Conversation, reader: User) {
    const found = this.conversations.find((c) => c.id === conversation.id);
    if (!found) return;
    if (reader.id === found.sellerId) found.sellerLastReadAt = now();
    else found.customerLastReadAt = now();
    this.conversationListeners.forEach((fn) => fn({ ...found }));
  }
  subscribeToMessages(conversationId: string, onMessage: (m: Message) => void): Unsubscribe {
    const fn = (m: Message) => m.conversationId === conversationId && onMessage(m);
    this.messageListeners.add(fn);
    return () => this.messageListeners.delete(fn);
  }
  subscribeToConversations(user: User, onChange: (c: Conversation) => void): Unsubscribe {
    const fn = (c: Conversation) => (c.customerId === user.id || c.sellerId === user.id) && onChange(c);
    this.conversationListeners.add(fn);
    return () => this.conversationListeners.delete(fn);
  }
}

// En memoria la foto no se sube: se usa la misma URI local del teléfono.
export class MemoryImageStorage implements ImageStorage {
  async uploadProductImage(_owner: User, image: LocalImage) {
    return image.uri;
  }
}

export class MemoryTypingRepository implements TypingRepository {
  private listeners = new Set<(conversationId: string, userId: string, typing: boolean) => void>();

  join(conversationId: string, me: User, onOtherTyping: (typing: boolean) => void): TypingSession {
    const fn = (cid: string, uid: string, typing: boolean) => {
      if (cid === conversationId && uid !== me.id) onOtherTyping(typing);
    };
    this.listeners.add(fn);
    const emit = (typing: boolean) => this.listeners.forEach((l) => l(conversationId, me.id, typing));
    return {
      setTyping: emit,
      leave: () => {
        emit(false);
        this.listeners.delete(fn);
      },
    };
  }
}
