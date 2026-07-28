export type UserRole = 'admin' | 'manager' | 'viewer';

export type User = {
  id: string;
  name: string;
  email: string;
  role: UserRole;
};
