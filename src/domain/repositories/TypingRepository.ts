import { User } from '../entities/User';

// Sesión de "escribiendo..." dentro de una conversación.
export interface TypingSession {
  setTyping(typing: boolean): void;
  leave(): void;
}

// Puerto separado del chat (ISP): mandar mensajes y avisar que alguien escribe
// son responsabilidades distintas y cada proveedor las resuelve de otra forma.
export interface TypingRepository {
  join(conversationId: string, me: User, onOtherTyping: (typing: boolean) => void): TypingSession;
}
