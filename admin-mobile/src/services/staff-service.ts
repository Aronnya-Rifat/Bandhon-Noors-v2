import { apiRequest } from "@/lib/api";
import type { AdminRole } from "@/types/auth";

export interface AdminStaffUser {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  role: AdminRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export function getAdminStaff(token: string) {
  return apiRequest<AdminStaffUser[]>("/admin/users", { token });
}

export function updateAdminStaffStatus(
  token: string,
  adminId: number,
  isActive: boolean,
) {
  return apiRequest<AdminStaffUser>(`/admin/users/${adminId}/status`, {
    method: "PATCH",
    token,
    body: JSON.stringify({ is_active: isActive }),
  });
}

export interface CreateAdminStaffInput {
  name: string;
  email: string;
  phone: string | null;
  password: string;
}

export function createAdminStaff(token: string, input: CreateAdminStaffInput) {
  return apiRequest<AdminStaffUser>("/admin/users", {
    method: "POST",
    token,
    body: JSON.stringify(input),
  });
}
