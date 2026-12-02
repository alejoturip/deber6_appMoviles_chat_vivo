import { ValidationError } from '../../domain/errors';
import { User } from '../../domain/entities/User';
import { AuthRepository } from '../../domain/repositories/AuthRepository';

export class SignIn {
  constructor(private readonly auth: AuthRepository) {}

  async execute(email: string, password: string): Promise<User> {
    if (!email.trim() || !password) {
      throw new ValidationError('Ingresa tu correo y tu contraseña.');
    }
    return this.auth.signIn(email.trim().toLowerCase(), password);
  }
}
