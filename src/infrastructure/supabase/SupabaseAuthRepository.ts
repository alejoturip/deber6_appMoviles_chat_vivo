import { AuthError } from '../../domain/errors';
import { User } from '../../domain/entities/User';
import { AuthRepository, SignUpData } from '../../domain/repositories/AuthRepository';
import { supabase } from './client';
import { ProfileRow, toUser } from './mappers';

export class SupabaseAuthRepository implements AuthRepository {
  async signUp({ name, email, password, role }: SignUpData): Promise<User> {
    // El perfil (nombre + rol) lo crea un trigger en la base a partir de estos metadatos.
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name, role } },
    });
    if (error) throw new AuthError(error.message);
    if (!data.user) throw new AuthError('No se pudo crear la cuenta.');

    if (!data.session) {
      // Pasa cuando "Confirm email" está activo en Supabase.
      throw new AuthError('Cuenta creada. Confirma tu correo o desactiva "Confirm email" en Supabase.');
    }
    return { id: data.user.id, name, email, role };
  }

  async signIn(email: string, password: string): Promise<User> {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw new AuthError('Correo o contraseña incorrectos.');
    return this.loadProfile(data.user.id, data.user.email ?? email);
  }

  async signOut(): Promise<void> {
    const { error } = await supabase.auth.signOut();
    if (error) throw new AuthError(error.message);
  }

  async getCurrentUser(): Promise<User | null> {
    const { data } = await supabase.auth.getSession();
    const authUser = data.session?.user;
    if (!authUser) return null;
    try {
      return await this.loadProfile(authUser.id, authUser.email ?? '');
    } catch {
      return null;
    }
  }

  private async loadProfile(id: string, email: string): Promise<User> {
    const { data, error } = await supabase
      .from('profiles')
      .select('id, name, role')
      .eq('id', id)
      .single<ProfileRow>();
    if (error || !data) throw new AuthError('No se encontró el perfil del usuario.');
    return toUser(data, email);
  }
}
