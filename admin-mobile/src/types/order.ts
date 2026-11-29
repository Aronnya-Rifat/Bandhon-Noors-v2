export type OrderStatus =
  | "PENDING"
  | "CONFIRMED"
  | "PROCESSING"
  | "SHIPPED"
  | "DELIVERED"
  | "CANCELLED";

export type DeliveryArea =
  | "DHAKA"
  | "OUTSIDE";

export type PaymentMethod =
  | "COD"
  | "BKASH"
  | "NAGAD"
  | "BANK"
  | "CARD"
  | "MOBILE_BANKING";

export type PaymentStatus =
  | "PENDING"
  | "SUCCESS"
  | "FAILED"
  | "REFUNDED";

export interface OrderItem {
  id: number;
  variant_id: number;
  product_name: string;
  variant_info: string;
  quantity: number;
  unit_price: number;
}

export interface OrderPayment {
  id: number;
  order_id: number;
  amount: number;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  transaction_id: string | null;
  sender_number: string | null;
  verified_by_id: number | null;
  verified_at: string | null;
  verification_note: string | null;
  created_at: string;
}

export interface AdminOrder {
  id: number;
  customer_id: number;
  customer_name: string;
  customer_email: string;
  status: OrderStatus;
  subtotal: number;
  delivery_area: DeliveryArea;
  delivery_charge: number;
  total_amount: number;
  shipping_address: string;
  courier_name: string | null;
  tracking_number: string | null;
  items: OrderItem[];
  payment: OrderPayment | null;
  created_at: string;
  updated_at: string;
}

export interface AdminOrderPage {
  items: AdminOrder[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface AdminOrderQuery {
  page?: number;
  query?: string;
  status?: OrderStatus | "";
}

export interface ShipmentUpdateInput {
  courier_name: string;
  tracking_number: string;
}

export interface PaymentVerificationInput {
  decision: "APPROVE" | "REJECT";
  note?: string;
}
