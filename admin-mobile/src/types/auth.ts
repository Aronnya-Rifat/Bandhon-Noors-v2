export type AdminRole =
  | "ADMIN"
  | "SUPER_ADMIN";

export interface AdminUser {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: AdminRole;
  is_active: boolean;
  must_change_password: boolean;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
}
