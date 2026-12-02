import { Message } from '../../domain/entities/Message';
import { ChatRepository } from '../../domain/repositories/ChatRepository';

export class GetMessages {
  constructor(private readonly chat: ChatRepository) {}

  async execute(conversationId: string): Promise<Message[]> {
    const list = await this.chat.listMessages(conversationId);
    return [...list].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }
}
