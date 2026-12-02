import { Account, Client, Databases, Storage } from 'react-native-appwrite';
import { env } from '../../config/env';

export const client = new Client()
  .setEndpoint(env.appwriteEndpoint)
  .setProject(env.appwriteProjectId)
  .setPlatform(env.appwritePlatform);

export const account = new Account(client);
export const databases = new Databases(client);
export const storage = new Storage(client);

export const ids = {
  database: env.appwriteDatabaseId,
  products: env.appwriteProductsCollectionId,
  conversations: env.appwriteConversationsCollectionId,
  messages: env.appwriteMessagesCollectionId,
  typing: env.appwriteTypingCollectionId,
  imagesBucket: env.appwriteImagesBucketId,
};

// Canal de Realtime de una colección: databases.<db>.collections.<col>.documents
export const collectionChannel = (collectionId: string) =>
  `databases.${ids.database}.collections.${collectionId}.documents`;
