// Crea en Appwrite todo lo que usa Al Toque: base, colecciones, bucket de fotos
// y la función que reparte los permisos del chat.
// Uso:
//   APPWRITE_ENDPOINT=https://nyc.cloud.appwrite.io/v1 \
//   APPWRITE_PROJECT_ID=xxx APPWRITE_API_KEY=xxx node appwrite/setup.mjs
// La API key necesita: databases.*, collections.*, attributes.*, indexes.*,
// buckets.read/write y functions.read/write.
import { execFileSync } from 'node:child_process';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  Client, Databases, DatabasesIndexType, Functions, Permission, ProjectKeyScopes, Role, Runtime, Storage,
} from 'node-appwrite';
import { InputFile } from 'node-appwrite/file';

const { APPWRITE_ENDPOINT, APPWRITE_PROJECT_ID, APPWRITE_API_KEY } = process.env;
if (!APPWRITE_PROJECT_ID || !APPWRITE_API_KEY) {
  console.error('Faltan APPWRITE_PROJECT_ID y/o APPWRITE_API_KEY.');
  process.exit(1);
}

const client = new Client()
  .setEndpoint(APPWRITE_ENDPOINT ?? 'https://nyc.cloud.appwrite.io/v1')
  .setProject(APPWRITE_PROJECT_ID)
  .setKey(APPWRITE_API_KEY);
const db = new Databases(client);
const storage = new Storage(client);
const functions = new Functions(client);

const databaseId = 'chat_db';

// Permisos por documento (documentSecurity). A nivel de colección los usuarios
// logueados solo pueden CREAR; leer y editar depende de los permisos de cada
// documento, que pone la app (dueño) y la función permisos-chat (el otro participante).
// El catálogo es la excepción: cualquier usuario logueado lo puede leer.
const createOnly = [Permission.create(Role.users())];

const str = (key, size, required = true) => ({ type: 'string', key, size, required });
const num = (key) => ({ type: 'float', key, required: true });
const bool = (key) => ({ type: 'boolean', key, required: true });

const collections = [
  {
    id: 'products',
    name: 'Productos',
    permissions: [Permission.read(Role.users()), Permission.create(Role.users())],
    attributes: [
      str('sellerId', 64), str('sellerName', 120), str('name', 120),
      str('description', 2000), num('price'), str('imageUrl', 1000, false),
    ],
    indexes: [['sellerId']],
  },
  {
    id: 'conversations',
    name: 'Conversaciones',
    permissions: createOnly,
    attributes: [
      str('productId', 64), str('productName', 120), str('customerId', 64), str('customerName', 120),
      str('sellerId', 64), str('sellerName', 120), str('lastMessage', 1000, false), str('lastMessageAt', 40, false),
      str('lastSenderId', 64, false), str('customerLastReadAt', 40, false), str('sellerLastReadAt', 40, false),
    ],
    indexes: [['productId'], ['customerId'], ['sellerId']],
  },
  {
    id: 'messages',
    name: 'Mensajes',
    permissions: createOnly,
    attributes: [
      str('conversationId', 64), str('senderId', 64), str('senderName', 120),
      str('senderRole', 16), str('text', 1000),
    ],
    indexes: [['conversationId']],
  },
  {
    id: 'typing',
    name: 'Escribiendo',
    permissions: createOnly,
    attributes: [str('conversationId', 64), str('userId', 64), bool('typing')],
    indexes: [['conversationId', 'userId']],
  },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const alreadyExists = (e) => e?.code === 409;

async function waitForAttributes(collectionId) {
  for (let i = 0; i < 60; i++) {
    const { attributes } = await db.listAttributes({ databaseId, collectionId });
    if (attributes.every((a) => a.status === 'available')) return;
    await sleep(1000);
  }
  throw new Error(`Los atributos de ${collectionId} no quedaron disponibles a tiempo.`);
}

// ---------- Base y colecciones ----------
try {
  await db.create({ databaseId, name: 'Chat DB' });
  console.log('Base de datos creada');
} catch (e) {
  if (!alreadyExists(e)) throw e;
  console.log('La base de datos ya existía');
}

for (const col of collections) {
  const settings = { databaseId, collectionId: col.id, name: col.name, permissions: col.permissions, documentSecurity: true };
  try {
    await db.createCollection(settings);
    console.log(`Colección ${col.id} creada`);
  } catch (e) {
    if (!alreadyExists(e)) throw e;
    // Si ya existía (versión anterior del script), se le aplican los permisos nuevos.
    await db.updateCollection(settings);
    console.log(`Colección ${col.id} actualizada con permisos por documento`);
  }

  for (const a of col.attributes) {
    try {
      const base = { databaseId, collectionId: col.id, key: a.key, required: a.required };
      if (a.type === 'float') await db.createFloatAttribute(base);
      else if (a.type === 'boolean') await db.createBooleanAttribute(base);
      else await db.createStringAttribute({ ...base, size: a.size });
    } catch (e) {
      if (!alreadyExists(e)) throw e;
    }
  }

  await waitForAttributes(col.id);

  for (const attrs of col.indexes) {
    try {
      await db.createIndex({
        databaseId, collectionId: col.id, key: `idx_${attrs.join('_')}`,
        type: DatabasesIndexType.Key, attributes: attrs,
      });
    } catch (e) {
      if (!alreadyExists(e)) throw e;
    }
  }
  console.log(`Atributos e índices de ${col.id} listos`);
}

// ---------- Bucket de fotos ----------
const bucket = {
  bucketId: 'product-images',
  name: 'Fotos de productos',
  // Las fotos del catálogo son públicas; subir, solo usuarios logueados.
  permissions: [Permission.read(Role.any()), Permission.create(Role.users())],
  fileSecurity: true,
  maximumFileSize: 5 * 1024 * 1024,
  allowedFileExtensions: ['jpg', 'jpeg', 'png', 'webp', 'heic'],
};
try {
  await storage.createBucket(bucket);
  console.log('Bucket product-images creado');
} catch (e) {
  if (!alreadyExists(e)) throw e;
  await storage.updateBucket(bucket);
  console.log('Bucket product-images actualizado');
}

// ---------- Función que reparte permisos ----------
const functionId = 'permisos-chat';
const events = ['conversations', 'messages', 'typing'].map(
  (c) => `databases.${databaseId}.collections.${c}.documents.*.create`,
);
const fn = {
  functionId,
  name: 'Permisos del chat',
  runtime: Runtime.Node22,
  events,
  timeout: 15,
  entrypoint: 'src/main.js',
  commands: 'npm install',
  scopes: [ProjectKeyScopes.DocumentsRead, ProjectKeyScopes.DocumentsWrite],
};
try {
  await functions.create(fn);
  console.log('Función permisos-chat creada');
} catch (e) {
  if (!alreadyExists(e)) throw e;
  const { functionId: _id, ...rest } = fn;
  await functions.update({ functionId, ...rest });
  console.log('Función permisos-chat actualizada');
}

// Empaqueta appwrite/functions/permisos-chat en un .tar.gz y lo despliega.
const here = dirname(fileURLToPath(import.meta.url));
const archive = join(mkdtempSync(join(tmpdir(), 'altoque-')), 'permisos-chat.tar.gz');
execFileSync('tar', ['-czf', archive, '-C', join(here, 'functions', 'permisos-chat'), '.']);
await functions.createDeployment({
  functionId,
  code: InputFile.fromPath(archive, 'permisos-chat.tar.gz'),
  activate: true,
  entrypoint: 'src/main.js',
  commands: 'npm install',
});
console.log('Función desplegada (tarda un minuto en compilar; revisa Functions > permisos-chat)');

console.log('Listo. Ya puedes poner EXPO_PUBLIC_BACKEND=appwrite');
