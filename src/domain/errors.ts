// Errores propios del dominio. La UI solo conoce estos, no los de Supabase o Appwrite.
export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DomainError';
  }
}

export class ValidationError extends DomainError {}
export class AuthError extends DomainError {}
export class NotFoundError extends DomainError {}
