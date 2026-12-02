import { AuthError } from '../../domain/errors';
import { Conversation } from '../../domain/entities/Conversation';
import { Product } from '../../domain/entities/Product';
import { User } from '../../domain/entities/User';
import { ChatRepository } from '../../domain/repositories/ChatRepository';

// El cliente abre (o retoma) la conversación sobre un producto concreto.
export class OpenConversation {
  constructor(private readonly chat: ChatRepository) {}

  async execute(customer: User, product: Product): Promise<Conversation> {
    if (customer.role !== 'customer') {
      throw new AuthError('Solo un cliente puede iniciar una conversación.');
    }
    return this.chat.getOrCreateConversation(customer, product);
  }
}
