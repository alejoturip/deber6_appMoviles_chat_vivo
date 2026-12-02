import { Message } from '../../domain/entities/Message';
import { ChatRepository, Unsubscribe } from '../../domain/repositories/ChatRepository';

export class SubscribeToMessages {
  constructor(private readonly chat: ChatRepository) {}

  execute(conversationId: string, onMessage: (message: Message) => void): Unsubscribe {
    return this.chat.subscribeToMessages(conversationId, onMessage);
  }
}
