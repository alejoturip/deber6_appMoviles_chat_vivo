import { AuthError } from '../../domain/errors';
import { Conversation, isParticipant } from '../../domain/entities/Conversation';
import { User } from '../../domain/entities/User';
import { ChatRepository } from '../../domain/repositories/ChatRepository';

// Guarda en la base hasta dónde leyó el usuario. Con eso se calcula el punto de
// "nuevo" en la bandeja y el doble check de "visto" en el chat.
export class MarkConversationRead {
  constructor(private readonly chat: ChatRepository) {}

  async execute(conversation: Conversation, reader: User): Promise<void> {
    if (!isParticipant(conversation, reader)) throw new AuthError('No participas en esta conversación.');
    await this.chat.markAsRead(conversation, reader);
  }
}
