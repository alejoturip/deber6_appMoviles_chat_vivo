import { Conversation } from '../../domain/entities/Conversation';
import { User } from '../../domain/entities/User';
import { ChatRepository, Unsubscribe } from '../../domain/repositories/ChatRepository';

export class SubscribeToConversations {
  constructor(private readonly chat: ChatRepository) {}

  execute(user: User, onChange: (conversation: Conversation) => void): Unsubscribe {
    return this.chat.subscribeToConversations(user, onChange);
  }
}
