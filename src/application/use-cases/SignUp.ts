import { ValidationError } from '../../domain/errors';
import { User } from '../../domain/entities/User';
import { AuthRepository, SignUpData } from '../../domain/repositories/AuthRepository';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export class SignUp {
  constructor(private readonly auth: AuthRepository) {}

  async execute(data: SignUpData): Promise<User> {
    const name = data.name.trim();
    const email = data.email.trim().toLowerCase();

    if (name.length < 2) throw new ValidationError('Escribe tu nombre completo.');
    if (!EMAIL_REGEX.test(email)) throw new ValidationError('El correo no es válido.');
    if (data.password.length < 8) {
      throw new ValidationError('La contraseña debe tener al menos 8 caracteres.');
    }

    return this.auth.signUp({ ...data, name, email });
  }
}
