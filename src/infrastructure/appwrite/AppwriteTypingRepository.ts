import { ID, Permission, Query, Role } from 'react-native-appwrite';
import { User } from '../../domain/entities/User';
import { TypingRepository, TypingSession } from '../../domain/repositories/TypingRepository';
import { client, collectionChannel, databases, ids } from './client';
import { TypingDoc } from './mappers';

// Appwrite no tiene Presence. Cada participante tiene un documento en la colección
// "typing" con un booleano, y el otro lo escucha por Realtime.
export class AppwriteTypingRepository implements TypingRepository {
  join(conversationId: string, me: User, onOtherTyping: (typing: boolean) => void): TypingSession {
    let docId: Promise<string> | null = null;
    let last: boolean | null = null;

    const ensureDoc = () => {
      docId ??= (async () => {
        const found = await databases.listDocuments<TypingDoc>({
          databaseId: ids.database,
          collectionId: ids.typing,
          queries: [Query.equal('conversationId', conversationId), Query.equal('userId', me.id), Query.limit(1)],
        });
        if (found.documents[0]) return found.documents[0].$id;
        const created = await databases.createDocument<TypingDoc>({
          databaseId: ids.database,
          collectionId: ids.typing,
          documentId: ID.unique(),
          data: { conversationId, userId: me.id, typing: false },
          permissions: [Permission.read(Role.user(me.id)), Permission.update(Role.user(me.id))],
        });
        return created.$id;
      })();
      return docId;
    };

    const write = (typing: boolean) => {
      if (typing === last) return;
      last = typing;
      ensureDoc()
        .then((documentId) =>
          databases.updateDocument({ databaseId: ids.database, collectionId: ids.typing, documentId, data: { typing } }),
        )
        .catch(() => {
          // El indicador es decorativo: si falla, el chat sigue funcionando.
          docId = null;
          last = null;
        });
    };

    const unsubscribe = client.subscribe<TypingDoc>(collectionChannel(ids.typing), (event) => {
      const doc = event.payload;
      if (doc.conversationId === conversationId && doc.userId !== me.id) onOtherTyping(doc.typing);
    });

    return {
      setTyping: write,
      leave() {
        write(false);
        unsubscribe();
      },
    };
  }
}
