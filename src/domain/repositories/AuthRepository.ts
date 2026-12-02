import { User, UserRole } from '../entities/User';

export interface SignUpData {
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

export interface AuthRepository {
  signUp(data: SignUpData): Promise<User>;
  signIn(email: string, password: string): Promise<User>;
  signOut(): Promise<void>;
  getCurrentUser(): Promise<User | null>;
}
