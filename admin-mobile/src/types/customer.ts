export interface AdminCustomer {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  is_active: boolean;
  order_count: number;
  total_spent: number;
  created_at: string;
}

export interface AdminCustomerPage {
  items: AdminCustomer[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface AdminCustomerQuery {
  page?: number;
  query?: string;
}
