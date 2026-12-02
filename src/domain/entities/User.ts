export type UserRole = 'seller' | 'customer';

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}
