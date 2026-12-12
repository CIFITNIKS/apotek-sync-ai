export const roles = ["pemilik", "admin", "kasir"] as const;

export type UserRole = (typeof roles)[number];

export interface AuthUser {
  id: string;
  name: string;
  role: UserRole;
}

export interface UserAccount extends AuthUser {
  username: string;
  passwordHash: string;
  isActive: boolean;
}

export interface AuthRepository {
  findById(id: string): Promise<AuthUser | null>;
  findByUsername(username: string): Promise<UserAccount | null>;
  recordFailedLogin(username: string): Promise<void>;
  recordLoginSuccess(userId: string, username: string): Promise<void>;
}
