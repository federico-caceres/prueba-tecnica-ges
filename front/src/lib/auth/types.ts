export type UserRole = "admin" | "manager";

export interface UserSession {
  accessToken: string;
  userId: string;
  email: string;
  role: UserRole;
}

export interface LoginResponse {
  accessToken: string;
}
