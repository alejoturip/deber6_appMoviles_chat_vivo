import { AuthError } from '../../domain/errors';
import { Conversation, isParticipant } from '../../domain/entities/Conversation';
import { User } from '../../domain/entities/User';
import { TypingRepository, TypingSession } from '../../domain/repositories/TypingRepository';

// Entra al canal de "escribiendo..." de una conversación.
export class JoinTyping {
  constructor(private readonly typing: TypingRepository) {}

  execute(conversation: Conversation, me: User, onOtherTyping: (typing: boolean) => void): TypingSession {
    if (!isParticipant(conversation, me)) throw new AuthError('No participas en esta conversación.');
    return this.typing.join(conversation.id, me, onOtherTyping);
  }
}
