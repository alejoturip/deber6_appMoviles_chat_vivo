import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { User, UserRole } from '../../domain/entities/User';
import { useCases } from '../../config/container';

interface AuthContextValue {
  user: User | null;
  booting: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (data: { name: string; email: string; password: string; role: UserRole }) => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [booting, setBooting] = useState(true);

  // Restaura la sesión guardada al abrir la app
  useEffect(() => {
    useCases.getCurrentUser
      .execute()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setBooting(false));
  }, []);

  const signIn = useCallback(async (email: string, password: string) => {
    setUser(await useCases.signIn.execute(email, password));
  }, []);

  const signUp = useCallback(async (data: { name: string; email: string; password: string; role: UserRole }) => {
    setUser(await useCases.signUp.execute(data));
  }, []);

  const signOut = useCallback(async () => {
    await useCases.signOut.execute();
    setUser(null);
  }, []);

  const value = useMemo(
    () => ({ user, booting, signIn, signUp, signOut }),
    [user, booting, signIn, signUp, signOut],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth debe usarse dentro de AuthProvider');
  return ctx;
}
