# Al Toque: chat en tiempo real entre cliente y vendedor (Deber 6)

Autor: Rosmy Alejandro Fabara Vinueza, estudiante de Desarrollo de Software, Escuela Politécnica Nacional (EPN).

Al Toque es una app móvil hecha con Expo, React Native y TypeScript. El nombre viene de la expresión "al toque" (al instante), que es justo lo que promete el chat en tiempo real. Hay dos roles: el vendedor publica productos y el cliente pregunta por ellos en un chat en tiempo real. El backend es Supabase (Auth, Postgres y Realtime). Para la segunda parte del video, la misma app se migra a Appwrite cambiando solo la capa de infraestructura.

## Cómo está organizado

```
src/
  domain/           entidades, errores y puertos (interfaces de los repositorios)
  application/      casos de uso (SignIn, SendMessage, OpenConversation...)
  infrastructure/
    supabase/       adaptadores originales
    appwrite/       adaptadores de la migración
    memory/         adaptador en memoria, solo para las pruebas
  config/           env.ts y container.ts (el único sitio que elige el backend)
  presentation/     pantallas, componentes, tema y AuthContext
```

La regla de dependencias va hacia adentro: presentation usa application, application usa domain, e infrastructure implementa las interfaces de domain. El dominio y los casos de uso no importan nada de Supabase, Appwrite ni React Native.

Qué hace cada capa:

- Domain: define User, Product, Conversation y Message, y los puertos AuthRepository, ProductRepository y ChatRepository. El tiempo real está dentro del puerto del chat (subscribeToMessages y subscribeToConversations).
- Application: un caso de uso por acción. Aquí viven las reglas, por ejemplo que solo un vendedor publica productos, que solo un cliente abre conversaciones, que un mensaje no puede ir vacío ni pasar de 1000 caracteres y que solo participan los dos involucrados.
- Infrastructure: traduce entre el dominio y cada proveedor (filas snake_case de Postgres o documentos de Appwrite) mediante mappers.
- Presentation: las pantallas llaman a los casos de uso a través de container.ts. Ninguna pantalla conoce al proveedor.

## SOLID en el código

- S: cada caso de uso tiene una sola razón de cambio (SendMessage valida y envía, nada más). Los mappers están separados de los repositorios.
- O: para añadir Appwrite no toqué ningún caso de uso ni pantalla; agregué clases nuevas que implementan los mismos puertos.
- L: SupabaseChatRepository, AppwriteChatRepository y MemoryChatRepository son intercambiables. Las pruebas corren los mismos casos de uso con el de memoria.
- I: los puertos son pequeños y separados por responsabilidad (auth, productos, chat) en vez de un repositorio gigante.
- D: los casos de uso reciben la interfaz por constructor y container.ts inyecta la implementación concreta.

## Diseño de la interfaz

La identidad visual sale del tema de la app, que es comprar y preguntar en un mercado. El logo es un globo de chat color caléndula con un rayo verde pino: la pregunta y la respuesta que llega al toque. Está en src/presentation/components/BrandMark.tsx, y el ícono, el ícono adaptativo de Android y el splash se generaron con los mismos colores. El verde pino es el color principal y la caléndula se reserva para lo que tiene que ver con precios: la etiqueta de precio con su agujero, el botón de publicar y los avisos de mensajes nuevos. Los títulos usan Bricolage Grotesque y el texto usa DM Sans, cargadas con expo-font.

Lo que tiene cada pantalla:

- Login y registro: encabezado con una animación Lottie hecha para la app (assets/lottie/mercado.json): una clienta pregunta en un puesto de mercado y la vendedora responde con un check y la saluda. Es la única animación automática y se queda quieta si el teléfono tiene "reducir movimiento". En web, donde Lottie necesita otra librería, se ve una vista previa del chat, selector entre iniciar sesión y registrarse, tipo de cuenta como tarjetas de radio, errores debajo de cada campo, botón para mostrar la contraseña, medidor de fuerza y salto de campo con la tecla siguiente.
- Inicio: barra inferior con Catálogo o Productos y Chats, buscador para el cliente, contador de productos para el vendedor, punto amarillo en los chats con mensajes nuevos y estados vacíos que dicen qué hacer.
- Publicar producto: vista previa en vivo de la foto y de la etiqueta de precio mientras se llena el formulario.
- Chat: franja con el producto consultado, separadores por día, burbujas agrupadas cuando escribe la misma persona, preguntas rápidas para el primer mensaje, vibración al enviar y recibir (en el teléfono) y Enter para enviar en web.

Todo el tema está en src/presentation/theme/index.ts.

## Modo demo

Con EXPO_PUBLIC_BACKEND=demo la app usa los repositorios en memoria con datos de ejemplo, sin Supabase ni Appwrite. Sirve para revisar la interfaz. Las cuentas son cliente@demo.com y vendedor@demo.com, las dos con la clave demo1234. En este modo no hay chat entre dispositivos, porque los datos viven solo en ese teléfono.

## Puesta en marcha con Supabase

1. Crea un proyecto en Supabase.
2. En Authentication > Providers > Email, desactiva "Confirm email".
3. En el SQL Editor pega y ejecuta supabase/schema.sql. Crea las tablas, el trigger que genera el perfil con su rol, las políticas RLS y activa Realtime en messages y conversations.
4. Después ejecuta supabase/mejoras.sql. Agrega las columnas de lectura, el trigger que mantiene el último mensaje, la función mark_conversation_read y el bucket product-images con sus políticas. Se puede correr más de una vez.
5. Copia .env.example a .env y llena EXPO_PUBLIC_SUPABASE_URL y EXPO_PUBLIC_SUPABASE_KEY.
6. Instala y corre:

```
npm install
npx expo start
```

Para probar el tiempo real abre la app en dos teléfonos con Expo Go (por ejemplo un iPhone y un Android) escaneando el mismo código QR. Regístrate en una como vendedor y publica un producto. En la otra regístrate como cliente, toca "Preguntar" y escribe. El mensaje aparece al instante en la bandeja del vendedor y dentro del chat.

## Migración a Appwrite (segundo segmento del video)

Archivos que se agregaron: toda la carpeta src/infrastructure/appwrite (client, mappers y los cinco adaptadores) y la carpeta appwrite (script de configuración y la función permisos-chat).

Archivos que se modificaron: solo src/config/container.ts, donde se elige qué adaptadores se instancian, y el .env con las claves del proyecto.

Archivos de domain, application y presentation que cambiaron: ninguno.

Pasos:

1. Crea un proyecto en Appwrite y añade una plataforma. Para Expo Go el identificador es host.exp.exponent; para web, el hostname (localhost).
2. Crea una API key con permisos de bases de datos, colecciones, atributos, índices, buckets y funciones. Luego ejecuta el script, que arma la base, las colecciones, el bucket de fotos y despliega la función de permisos:

```
APPWRITE_PROJECT_ID=xxx APPWRITE_API_KEY=xxx npm run setup:appwrite
```

3. En .env pon EXPO_PUBLIC_BACKEND=appwrite y EXPO_PUBLIC_APPWRITE_PROJECT_ID. Revisa en Functions > permisos-chat que el despliegue terminó (tarda cerca de un minuto).
4. Reinicia con npx expo start -c.

El fragmento que cambia en container.ts es este:

```ts
if (env.backend === 'appwrite') {
  return {
    auth: new AppwriteAuthRepository(),
    products: new AppwriteProductRepository(),
    chat: new AppwriteChatRepository(),
  };
}
```

Diferencias que absorben los adaptadores: el rol se guarda en las preferencias de la cuenta en Appwrite y en una tabla profiles en Supabase; el tiempo real es client.subscribe sobre el canal de la colección en Appwrite y postgres_changes en Supabase; los campos vienen en camelCase con $id y $createdAt en Appwrite y en snake_case en Supabase.

## Mejoras opcionales (parte 7)

Las cuatro siguen la misma regla de la arquitectura: primero un puerto o un caso de uso, luego un adaptador por proveedor. Ninguna pantalla importa Supabase ni Appwrite.

| Mejora | Dominio y aplicación | Supabase | Appwrite |
|---|---|---|---|
| Fotos desde la galería | Puerto ImageStorage y caso de uso UploadProductImage (solo vendedor, JPG/PNG/WEBP/HEIC, máximo 5 MB) | SupabaseImageStorage sube a Storage en product-images/<id del vendedor>/ | AppwriteImageStorage sube al bucket product-images |
| "Escribiendo..." | Puerto TypingRepository y caso de uso JoinTyping | Realtime Presence, sin tablas | Colección typing con un booleano por persona, escuchada por Realtime (Appwrite no tiene Presence) |
| Mensajes leídos en la base | Campos lastSenderId, customerLastReadAt y sellerLastReadAt; funciones hasUnread y seenByOther; caso de uso MarkConversationRead | Trigger on_message_inserted y función mark_conversation_read. Cada uno solo mueve su propia columna | Mismos campos en el documento de la conversación |
| Permisos por documento en Appwrite | No cambia | No aplica: ya lo hace RLS | documentSecurity en todas las colecciones y la función permisos-chat |

Qué se ve en la app:

- Publicar producto: se toca el recuadro y se elige una foto de la galería, con recorte 16:10. Mientras sube, el botón dice "Subiendo foto...". Si hace falta, todavía se puede pegar un enlace.
- Chat: cuando la otra persona escribe, el encabezado cambia a "escribiendo..." y aparece una burbuja abajo. Si deja de llegar la señal, se apaga sola a los 6 segundos.
- Chat: mis mensajes llevan un check al enviarse y un doble check caléndula cuando la otra persona ya los leyó.
- Bandeja: el punto amarillo y el contador de la pestaña Chats salen de la base, así que siguen ahí aunque cierres la app y la vuelvas a abrir.

Sobre los permisos de Appwrite: desde el cliente un usuario solo puede darse permisos a sí mismo, no a otra persona. Por eso la app crea cada conversación, mensaje y estado de "escribiendo" con permiso solo para su autor, y la función permisos-chat (appwrite/functions/permisos-chat) agrega al otro participante al instante con la API key del proyecto. Así nadie fuera del chat puede leerlo, igual que con RLS. Por ese detalle, a la otra persona el mensaje le llega por Realtime como "update" en lugar de "create", y el adaptador escucha los dos eventos.

## Pruebas y verificación

```
npm test          # casos de uso contra el adaptador en memoria
npm run typecheck
```

Las pruebas cubren validaciones de registro, permisos por rol, apertura de conversaciones, entrega de mensajes por suscripción, cancelación de la suscripción, mensajes leídos, "escribiendo..." y la validación de fotos.
