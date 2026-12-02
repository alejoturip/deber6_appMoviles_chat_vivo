import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CreateProduct, GetMessages, JoinTyping, ListConversations, ListProducts, MarkConversationRead, OpenConversation,
  SendMessage, SignIn, SignUp, SubscribeToMessages, UploadProductImage,
} from '../src/application/use-cases';
import { hasUnread, seenByOther } from '../src/domain/entities/Conversation';
import { AuthError, ValidationError } from '../src/domain/errors';
import { LocalImage } from '../src/domain/repositories/ImageStorage';
import {
  MemoryAuthRepository, MemoryChatRepository, MemoryImageStorage, MemoryProductRepository, MemoryTypingRepository,
} from '../src/infrastructure/memory/MemoryRepositories';

async function setup() {
  const auth = new MemoryAuthRepository();
  const products = new MemoryProductRepository();
  const chat = new MemoryChatRepository();
  const signUp = new SignUp(auth);
  const seller = await signUp.execute({ name: 'Vera Vendedora', email: 'vera@mail.com', password: 'clave1234', role: 'seller' });
  const customer = await signUp.execute({ name: 'Carlos Cliente', email: 'carlos@mail.com', password: 'clave1234', role: 'customer' });
  const product = await new CreateProduct(products).execute(seller, {
    name: 'Bicicleta', description: 'Bicicleta de montaña rodado 29', price: 250, imageUrl: null,
  });
  return { auth, products, chat, seller, customer, product };
}

test('registro valida correo y contraseña', async () => {
  const signUp = new SignUp(new MemoryAuthRepository());
  await assert.rejects(signUp.execute({ name: 'Ana', email: 'malo', password: 'clave1234', role: 'customer' }), ValidationError);
  await assert.rejects(signUp.execute({ name: 'Ana', email: 'a@b.com', password: '123', role: 'customer' }), ValidationError);
});

test('login con credenciales incorrectas falla', async () => {
  const { auth } = await setup();
  await assert.rejects(new SignIn(auth).execute('vera@mail.com', 'otra'), AuthError);
  const user = await new SignIn(auth).execute('vera@mail.com', 'clave1234');
  assert.equal(user.role, 'seller');
});

test('solo el vendedor publica y el cliente no', async () => {
  const { products, customer } = await setup();
  await assert.rejects(
    new CreateProduct(products).execute(customer, { name: 'Algo', description: 'Descripción larga', price: 5, imageUrl: null }),
    AuthError,
  );
});

test('cliente ve todo el catálogo y el vendedor solo lo suyo', async () => {
  const { products, seller, customer } = await setup();
  const list = new ListProducts(products);
  assert.equal((await list.execute(customer)).length, 1);
  assert.equal((await list.execute(seller)).length, 1);
});

test('chat: cliente pregunta y vendedor recibe en tiempo real', async () => {
  const { chat, seller, customer, product } = await setup();
  const conversation = await new OpenConversation(chat).execute(customer, product);
  // abrir otra vez devuelve la misma conversación
  assert.equal((await new OpenConversation(chat).execute(customer, product)).id, conversation.id);

  const received: string[] = [];
  const stop = new SubscribeToMessages(chat).execute(conversation.id, (m) => received.push(m.text));

  const send = new SendMessage(chat);
  await send.execute(conversation, customer, '  ¿Sigue disponible?  ');
  await send.execute(conversation, seller, 'Sí, está disponible');
  stop();
  await send.execute(conversation, customer, 'no debe llegar');

  assert.deepEqual(received, ['¿Sigue disponible?', 'Sí, está disponible']);
  const history = await new GetMessages(chat).execute(conversation.id);
  assert.equal(history.length, 3);

  const inbox = await new ListConversations(chat).execute(seller);
  assert.equal(inbox[0].lastMessage, 'no debe llegar');
});

test('no se puede enviar vacío ni como extraño', async () => {
  const { auth, chat, customer, product } = await setup();
  const conversation = await new OpenConversation(chat).execute(customer, product);
  const send = new SendMessage(chat);
  await assert.rejects(send.execute(conversation, customer, '   '), ValidationError);
  const intruder = await new SignUp(auth).execute({ name: 'Intruso', email: 'x@mail.com', password: 'clave1234', role: 'customer' });
  await assert.rejects(send.execute(conversation, intruder, 'hola'), AuthError);
  await assert.rejects(new OpenConversation(chat).execute(await new MemoryAuthRepository().signUp({ name: 'V', email: 'v@v.com', password: '12345678', role: 'seller' }), product), AuthError);
});

test('leídos: el punto de nuevo y el visto salen de lo guardado', async () => {
  const { chat, seller, customer, product } = await setup();
  const conversation = await new OpenConversation(chat).execute(customer, product);
  await new SendMessage(chat).execute(conversation, customer, '¿Hacen envíos?');

  let [inbox] = await new ListConversations(chat).execute(seller);
  assert.equal(hasUnread(inbox, seller), true);
  assert.equal(hasUnread(inbox, customer), false); // lo mío no cuenta como nuevo
  const [question] = await new GetMessages(chat).execute(conversation.id);
  assert.equal(seenByOther(inbox, customer, question.createdAt), false);

  await new MarkConversationRead(chat).execute(inbox, seller);
  [inbox] = await new ListConversations(chat).execute(seller);
  assert.equal(hasUnread(inbox, seller), false);
  assert.equal(seenByOther(inbox, customer, question.createdAt), true);
});

test('leídos: un extraño no puede marcar la conversación', async () => {
  const { auth, chat, customer, product } = await setup();
  const conversation = await new OpenConversation(chat).execute(customer, product);
  const intruder = await new SignUp(auth).execute({ name: 'Intruso', email: 'y@mail.com', password: 'clave1234', role: 'customer' });
  await assert.rejects(new MarkConversationRead(chat).execute(conversation, intruder), AuthError);
});

test('escribiendo: le llega solo a la otra persona', async () => {
  const { chat, seller, customer, product } = await setup();
  const conversation = await new OpenConversation(chat).execute(customer, product);
  const typing = new MemoryTypingRepository();
  const join = new JoinTyping(typing);

  const sellerSees: boolean[] = [];
  const customerSees: boolean[] = [];
  const sellerSession = join.execute(conversation, seller, (t) => sellerSees.push(t));
  const customerSession = join.execute(conversation, customer, (t) => customerSees.push(t));

  customerSession.setTyping(true);
  customerSession.setTyping(false);
  assert.deepEqual(sellerSees, [true, false]);
  assert.deepEqual(customerSees, []);

  sellerSession.leave();
  customerSession.setTyping(true);
  assert.deepEqual(sellerSees, [true, false]);
});

test('fotos: solo el vendedor sube y se valida tipo y tamaño', async () => {
  const { seller, customer } = await setup();
  const upload = new UploadProductImage(new MemoryImageStorage());
  const photo: LocalImage = { uri: 'file:///foto.jpg', mimeType: 'image/jpeg', fileName: 'foto.jpg', size: 1200, base64: null };

  assert.equal(await upload.execute(seller, photo), 'file:///foto.jpg');
  await assert.rejects(upload.execute(customer, photo), AuthError);
  await assert.rejects(upload.execute(seller, { ...photo, mimeType: 'application/pdf' }), ValidationError);
  await assert.rejects(upload.execute(seller, { ...photo, size: 6 * 1024 * 1024 }), ValidationError);
});
