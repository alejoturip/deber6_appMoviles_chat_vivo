// Datos de ejemplo para el modo demo (EXPO_PUBLIC_BACKEND=demo), sin base de datos.
import { MemoryAuthRepository, MemoryChatRepository, MemoryProductRepository } from './MemoryRepositories';

export async function createDemoRepositories() {
  const auth = new MemoryAuthRepository();
  const products = new MemoryProductRepository();
  const chat = new MemoryChatRepository();

  const seller = await auth.signUp({ name: 'Valeria Andrade', email: 'vendedor@demo.com', password: 'demo1234', role: 'seller' });
  const customer = await auth.signUp({ name: 'Carlos Mena', email: 'cliente@demo.com', password: 'demo1234', role: 'customer' });
  await auth.signOut();

  const bici = await products.create(seller, {
    name: 'Bicicleta de montaña aro 29',
    description: 'Cuadro de aluminio, frenos de disco hidráulicos y 21 velocidades. Usada dos meses.',
    price: 420,
    imageUrl: 'https://images.unsplash.com/photo-1532298229144-0ec0c57515c7?w=900',
  });
  await products.create(seller, {
    name: 'Audífonos inalámbricos',
    description: 'Cancelación de ruido activa, 30 horas de batería y estuche de carga. Nuevos y sellados.',
    price: 89.9,
    imageUrl: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=900',
  });
  await products.create(seller, {
    name: 'Silla ergonómica de oficina',
    description: 'Soporte lumbar regulable, brazos 3D y malla transpirable. Entrega en el Valle y Quito.',
    price: 159,
    imageUrl: null,
  });

  const conversation = await chat.getOrCreateConversation(customer, bici);
  await chat.sendMessage(conversation, customer, 'Hola, ¿la bicicleta sigue disponible?');
  await chat.sendMessage(conversation, seller, 'Hola Carlos, sí. La tengo en Sangolquí.');
  await chat.sendMessage(conversation, seller, 'Si quieres te mando más fotos de los frenos.');
  await chat.sendMessage(conversation, customer, '¿Tiene garantía o factura?');

  return { auth, products, chat };
}
