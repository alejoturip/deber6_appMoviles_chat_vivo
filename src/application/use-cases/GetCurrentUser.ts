import { User } from '../../domain/entities/User';
import { AuthRepository } from '../../domain/repositories/AuthRepository';

export class GetCurrentUser {
  constructor(private readonly auth: AuthRepository) {}

  execute(): Promise<User | null> {
    return this.auth.getCurrentUser();
  }
}
