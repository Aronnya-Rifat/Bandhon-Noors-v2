import { apiRequest } from "@/lib/api";
import {
  InventoryAdjustmentInput,
  InventoryTransaction,
  InventoryVariant,
} from "@/types/inventory";

export function getInventoryVariants(
  token: string,
) {
  return apiRequest<
    InventoryVariant[]
  >(
    "/admin/inventory/variants",
    {
      token,
    },
  );
}

export function getLowStockVariants(
  token: string,
) {
  return apiRequest<
    {
      variant_id: number;
      variant_code: string;
      stock_quantity: number;
      low_stock_threshold: number;
    }[]
  >(
    "/admin/inventory/low-stock",
    {
      token,
    },
  );
}

export function createInventoryAdjustment(
  token: string,
  data: InventoryAdjustmentInput,
) {
  return apiRequest<
    InventoryTransaction
  >(
    "/admin/inventory",
    {
      method: "POST",
      token,
      body: JSON.stringify(data),
    },
  );
}

export function getInventoryHistory(
  token: string,
  variantId: number,
) {
  return apiRequest<
    InventoryTransaction[]
  >(
    `/admin/inventory/${variantId}/history`,
    {
      token,
    },
  );
}
