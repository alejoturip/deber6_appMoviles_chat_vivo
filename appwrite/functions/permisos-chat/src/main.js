// Appwrite Function: da permiso de lectura a los dos participantes de un chat.
//
// Desde el cliente un usuario solo puede darse permisos a sí mismo. Esta función
// corre con la API key del proyecto cada vez que se crea una conversación, un
// mensaje o un estado de "escribiendo", y agrega a la otra persona. Es el
// equivalente a las políticas RLS de Supabase: nadie fuera del chat puede leerlo.
import { Client, Databases, Permission, Role } from 'node-appwrite';

const both = (a, b, actions) => [a, b].flatMap((id) => actions.map((act) => Permission[act](Role.user(id))));

export default async ({ req, res, log, error }) => {
  const doc = req.bodyJson ?? (typeof req.body === 'string' ? JSON.parse(req.body) : req.body);
  if (!doc?.$id || !doc.$collectionId) return res.json({ ok: false, reason: 'sin documento' });

  const client = new Client()
    .setEndpoint(process.env.APPWRITE_FUNCTION_API_ENDPOINT)
    .setProject(process.env.APPWRITE_FUNCTION_PROJECT_ID)
    .setKey(req.headers['x-appwrite-key']);
  const db = new Databases(client);
  const databaseId = doc.$databaseId;

  try {
    let permissions;
    if (doc.$collectionId === 'conversations') {
      // Los dos leen y actualizan (último mensaje y su fecha de lectura).
      permissions = both(doc.customerId, doc.sellerId, ['read', 'update']);
    } else {
      // Mensajes y "escribiendo": se buscan los participantes en la conversación.
      const conversation = await db.getDocument({
        databaseId,
        collectionId: 'conversations',
        documentId: doc.conversationId,
      });
      permissions = both(conversation.customerId, conversation.sellerId, ['read']);
      if (doc.$collectionId === 'typing') permissions.push(Permission.update(Role.user(doc.userId)));
    }

    await db.updateDocument({ databaseId, collectionId: doc.$collectionId, documentId: doc.$id, permissions });
    log(`Permisos listos para ${doc.$collectionId}/${doc.$id}`);
    return res.json({ ok: true });
  } catch (e) {
    error(`No se pudieron asignar permisos: ${e.message}`);
    return res.json({ ok: false }, 500);
  }
};
