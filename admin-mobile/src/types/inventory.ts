export type InventoryTransactionType =
  | "STOCK_IN"
  | "STOCK_OUT"
  | "ORDER"
  | "RETURN"
  | "ADJUSTMENT";

export interface InventoryVariant {
  variant_id: number;
  product_id: number;
  product_name: string;
  thumbnail_url: string | null;
  variant_code: string;
  color_theme: string | null;
  size: string | null;
  stock_quantity: number;
  low_stock_threshold: number;
}

export interface InventoryTransaction {
  id: number;
  variant_id: number;
  change_amount: number;
  transaction_type:
    InventoryTransactionType;
  note: string | null;
  created_by: number | null;
  created_at: string;
}

export interface InventoryAdjustmentInput {
  variant_id: number;
  change_amount: number;
  transaction_type:
    InventoryTransactionType;
  note?: string;
}
