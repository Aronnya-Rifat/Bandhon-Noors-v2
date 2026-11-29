export type ReviewVisibility =
  | ""
  | "visible"
  | "hidden";

export interface AdminReview {
  id: number;
  product_id: number;
  product_name: string;
  customer_id: number;
  customer_name: string;
  order_id: number;
  rating: number;
  comment: string;
  is_visible: boolean;
  created_at: string;
}

export interface AdminReviewPage {
  items: AdminReview[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}

export interface AdminReviewQuery {
  page?: number;
  visibility?: Exclude<
    ReviewVisibility,
    ""
  >;
}

export interface ReviewVisibilityResponse {
  id: number;
  is_visible: boolean;
}
