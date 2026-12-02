import { AuthError, ValidationError } from '../../domain/errors';
import { Conversation, isParticipant } from '../../domain/entities/Conversation';
import { Message } from '../../domain/entities/Message';
import { User } from '../../domain/entities/User';
import { ChatRepository } from '../../domain/repositories/ChatRepository';

const MAX_LENGTH = 1000;

export class SendMessage {
  constructor(private readonly chat: ChatRepository) {}

  async execute(conversation: Conversation, sender: User, text: string): Promise<Message> {
    const clean = text.trim();
    if (!clean) throw new ValidationError('El mensaje está vacío.');
    if (clean.length > MAX_LENGTH) {
      throw new ValidationError(`El mensaje no puede pasar de ${MAX_LENGTH} caracteres.`);
    }

    if (!isParticipant(conversation, sender)) throw new AuthError('No participas en esta conversación.');

    return this.chat.sendMessage(conversation, sender, clean);
  }
}
