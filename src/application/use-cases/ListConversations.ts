import { Conversation } from '../../domain/entities/Conversation';
import { User } from '../../domain/entities/User';
import { ChatRepository } from '../../domain/repositories/ChatRepository';

export class ListConversations {
  constructor(private readonly chat: ChatRepository) {}

  async execute(user: User): Promise<Conversation[]> {
    const list = await this.chat.listConversations(user);
    // Las más recientes primero.
    return [...list].sort((a, b) =>
      (b.lastMessageAt ?? b.createdAt).localeCompare(a.lastMessageAt ?? a.createdAt),
    );
  }
}
