// Variables públicas de Expo (EXPO_PUBLIC_*). Se copian de .env.example a .env
export type BackendName = 'supabase' | 'appwrite' | 'demo';

export const env = {
  backend: (process.env.EXPO_PUBLIC_BACKEND ?? 'supabase') as BackendName,

  supabaseUrl: process.env.EXPO_PUBLIC_SUPABASE_URL ?? '',
  // Supabase ahora la llama "publishable key"; se acepta también el nombre antiguo
  supabaseAnonKey:
    process.env.EXPO_PUBLIC_SUPABASE_KEY ?? process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '',

  appwriteEndpoint: process.env.EXPO_PUBLIC_APPWRITE_ENDPOINT ?? 'https://nyc.cloud.appwrite.io/v1',
  appwriteProjectId: process.env.EXPO_PUBLIC_APPWRITE_PROJECT_ID ?? '',
  appwritePlatform: process.env.EXPO_PUBLIC_APPWRITE_PLATFORM ?? 'host.exp.exponent',
  appwriteDatabaseId: process.env.EXPO_PUBLIC_APPWRITE_DATABASE_ID ?? 'chat_db',
  appwriteProductsCollectionId: process.env.EXPO_PUBLIC_APPWRITE_PRODUCTS_COLLECTION_ID ?? 'products',
  appwriteConversationsCollectionId:
    process.env.EXPO_PUBLIC_APPWRITE_CONVERSATIONS_COLLECTION_ID ?? 'conversations',
  appwriteMessagesCollectionId: process.env.EXPO_PUBLIC_APPWRITE_MESSAGES_COLLECTION_ID ?? 'messages',
  appwriteTypingCollectionId: process.env.EXPO_PUBLIC_APPWRITE_TYPING_COLLECTION_ID ?? 'typing',
  appwriteImagesBucketId: process.env.EXPO_PUBLIC_APPWRITE_IMAGES_BUCKET_ID ?? 'product-images',
};
