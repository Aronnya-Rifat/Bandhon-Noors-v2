import { apiRequest } from "@/lib/api";
import {
  AdminOrder,
  AdminOrderPage,
  AdminOrderQuery,
  OrderStatus,
  PaymentVerificationInput,
  ShipmentUpdateInput,
} from "@/types/order";

export function getAdminOrders(
  token: string,
  options: AdminOrderQuery = {},
) {
  const searchParams =
    new URLSearchParams();

  searchParams.set(
    "page",
    String(options.page ?? 1),
  );

  searchParams.set(
    "page_size",
    "50",
  );

  if (options.query?.trim()) {
    searchParams.set(
      "query",
      options.query.trim(),
    );
  }

  if (options.status) {
    searchParams.set(
      "status",
      options.status,
    );
  }

  return apiRequest<AdminOrderPage>(
    `/admin/orders?${searchParams.toString()}`,
    {
      token,
    },
  );
}

export function getAdminOrder(
  token: string,
  orderId: number,
) {
  return apiRequest<AdminOrder>(
    `/admin/orders/${orderId}`,
    {
      token,
    },
  );
}

export function updateAdminOrderStatus(
  token: string,
  orderId: number,
  status: OrderStatus,
) {
  const encodedStatus =
    encodeURIComponent(status);

  return apiRequest<AdminOrder>(
    `/admin/orders/${orderId}/status?new_status=${encodedStatus}`,
    {
      method: "PATCH",
      token,
    },
  );
}

export function updateAdminOrderShipment(
  token: string,
  orderId: number,
  data: ShipmentUpdateInput,
) {
  return apiRequest<AdminOrder>(
    `/admin/orders/${orderId}/shipment`,
    {
      method: "PATCH",
      token,
      body: JSON.stringify(data),
    },
  );
}

export function verifyAdminManualPayment(
  token: string,
  orderId: number,
  data: PaymentVerificationInput,
) {
  return apiRequest<AdminOrder>(
    `/admin/orders/${orderId}/payment`,
    {
      method: "PATCH",
      token,
      body: JSON.stringify(data),
    },
  );
}
