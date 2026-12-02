// Composition root: único lugar que sabe qué backend se usa.
// Para migrar de Supabase a Appwrite solo cambia la sección "Adaptadores".
import {
  CreateProduct,
  GetCurrentUser,
  GetMessages,
  JoinTyping,
  ListConversations,
  ListProducts,
  MarkConversationRead,
  OpenConversation,
  SendMessage,
  SignIn,
  SignOut,
  SignUp,
  SubscribeToConversations,
  SubscribeToMessages,
  UploadProductImage,
} from '../application/use-cases';
import { AuthRepository } from '../domain/repositories/AuthRepository';
import { ChatRepository } from '../domain/repositories/ChatRepository';
import { ImageStorage } from '../domain/repositories/ImageStorage';
import { ProductRepository } from '../domain/repositories/ProductRepository';
import { TypingRepository } from '../domain/repositories/TypingRepository';
import {
  AppwriteAuthRepository,
  AppwriteChatRepository,
  AppwriteImageStorage,
  AppwriteProductRepository,
  AppwriteTypingRepository,
} from '../infrastructure/appwrite';
import { MemoryImageStorage, MemoryTypingRepository } from '../infrastructure/memory/MemoryRepositories';
import { createDemoRepositories } from '../infrastructure/memory/seed';
import {
  SupabaseAuthRepository,
  SupabaseChatRepository,
  SupabaseImageStorage,
  SupabaseProductRepository,
  SupabaseTypingRepository,
} from '../infrastructure/supabase';
import { env } from './env';

// ---------- Adaptadores ----------
interface Repositories {
  auth: AuthRepository;
  products: ProductRepository;
  chat: ChatRepository;
  images: ImageStorage;
  typing: TypingRepository;
}

// Modo demo: los repositorios en memoria se crean con datos de ejemplo de forma asíncrona.
// Este proxy espera a que estén listos antes de delegar cada llamada.
function lazy<T extends object>(ready: Promise<T>): T {
  let instance: T | null = null;
  void ready.then((r) => (instance = r));
  return new Proxy({} as T, {
    get(_t, prop) {
      return (...args: unknown[]) => {
        if (instance) return (instance as Record<string | symbol, (...a: unknown[]) => unknown>)[prop](...args);
        // Las suscripciones son síncronas: se registran cuando el repo esté listo.
        let unsubscribe: (() => void) | null = null;
        let cancelled = false;
        const pending = ready.then((r) => {
          const result = (r as Record<string | symbol, (...a: unknown[]) => unknown>)[prop](...args);
          if (typeof result === 'function') {
            if (cancelled) (result as () => void)();
            else unsubscribe = result as () => void;
          }
          return result;
        });
        if (String(prop).startsWith('subscribe')) {
          return () => {
            cancelled = true;
            unsubscribe?.();
          };
        }
        return pending;
      };
    },
  });
}

function createRepositories(): Repositories {
  if (env.backend === 'demo') {
    const ready = createDemoRepositories();
    return {
      auth: lazy(ready.then((r) => r.auth)),
      products: lazy(ready.then((r) => r.products)),
      chat: lazy(ready.then((r) => r.chat)),
      // No dependen de los datos de ejemplo, así que se crean directo.
      images: new MemoryImageStorage(),
      typing: new MemoryTypingRepository(),
    };
  }
  if (env.backend === 'appwrite') {
    return {
      auth: new AppwriteAuthRepository(),
      products: new AppwriteProductRepository(),
      chat: new AppwriteChatRepository(),
      images: new AppwriteImageStorage(),
      typing: new AppwriteTypingRepository(),
    };
  }
  return {
    auth: new SupabaseAuthRepository(),
    products: new SupabaseProductRepository(),
    chat: new SupabaseChatRepository(),
    images: new SupabaseImageStorage(),
    typing: new SupabaseTypingRepository(),
  };
}

const repos = createRepositories();

// ---------- Casos de uso ----------
export const useCases = {
  signUp: new SignUp(repos.auth),
  signIn: new SignIn(repos.auth),
  signOut: new SignOut(repos.auth),
  getCurrentUser: new GetCurrentUser(repos.auth),
  listProducts: new ListProducts(repos.products),
  createProduct: new CreateProduct(repos.products),
  openConversation: new OpenConversation(repos.chat),
  listConversations: new ListConversations(repos.chat),
  getMessages: new GetMessages(repos.chat),
  sendMessage: new SendMessage(repos.chat),
  subscribeToMessages: new SubscribeToMessages(repos.chat),
  subscribeToConversations: new SubscribeToConversations(repos.chat),
  markConversationRead: new MarkConversationRead(repos.chat),
  uploadProductImage: new UploadProductImage(repos.images),
  joinTyping: new JoinTyping(repos.typing),
};
