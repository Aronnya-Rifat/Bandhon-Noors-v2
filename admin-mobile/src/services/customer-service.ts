import { apiRequest } from "@/lib/api";
import {
  AdminCustomerPage,
  AdminCustomerQuery,
} from "@/types/customer";

export function getAdminCustomers(
  token: string,
  options: AdminCustomerQuery = {},
) {
  const parameters =
    new URLSearchParams({
      page: String(
        options.page ?? 1,
      ),
      page_size: "50",
    });

  if (options.query?.trim()) {
    parameters.set(
      "query",
      options.query.trim(),
    );
  }

  return apiRequest<AdminCustomerPage>(
    `/admin/customers?${parameters.toString()}`,
    {
      token,
    },
  );
}
