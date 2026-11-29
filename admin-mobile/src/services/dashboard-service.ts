import { apiRequest } from "@/lib/api";
import {
  AdminDashboard,
} from "@/types/dashboard";

export function getAdminDashboard(
  token: string,
) {
  return apiRequest<AdminDashboard>(
    "/admin/dashboard",
    {
      token,
    },
  );
}
