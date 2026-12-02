import { ID } from 'react-native-appwrite';
import { AuthError } from '../../domain/errors';
import { User, UserRole } from '../../domain/entities/User';
import { AuthRepository, SignUpData } from '../../domain/repositories/AuthRepository';
import { account } from './client';

interface Prefs {
  role?: UserRole;
}

export class AppwriteAuthRepository implements AuthRepository {
  async signUp({ name, email, password, role }: SignUpData): Promise<User> {
    try {
      await account.create({ userId: ID.unique(), email, password, name });
      await account.createEmailPasswordSession({ email, password });
      // En Appwrite el rol se guarda en las preferencias de la cuenta.
      await account.updatePrefs<Prefs>({ prefs: { role } });
      return this.getCurrentUserOrThrow();
    } catch (e) {
      throw new AuthError(e instanceof Error ? e.message : 'No se pudo crear la cuenta.');
    }
  }

  async signIn(email: string, password: string): Promise<User> {
    try {
      await account.createEmailPasswordSession({ email, password });
    } catch {
      throw new AuthError('Correo o contraseña incorrectos.');
    }
    return this.getCurrentUserOrThrow();
  }

  async signOut(): Promise<void> {
    try {
      await account.deleteSession({ sessionId: 'current' });
    } catch (e) {
      throw new AuthError(e instanceof Error ? e.message : 'No se pudo cerrar la sesión.');
    }
  }

  async getCurrentUser(): Promise<User | null> {
    try {
      return await this.getCurrentUserOrThrow();
    } catch {
      return null;
    }
  }

  private async getCurrentUserOrThrow(): Promise<User> {
    const me = await account.get<Prefs>();
    return {
      id: me.$id,
      name: me.name,
      email: me.email,
      role: me.prefs.role === 'seller' ? 'seller' : 'customer',
    };
  }
}
