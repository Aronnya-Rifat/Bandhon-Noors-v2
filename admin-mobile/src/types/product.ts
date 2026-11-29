export interface AdminProduct {
  id: number;
  category_id: number;
  category_name: string | null;
  product_code: string;
  has_variants: boolean;
  name: string;
  description: string | null;
  price: number;
  weight: number | null;
  size_chart: string | null;
  is_active: boolean;
  is_featured: boolean;
  thumbnail_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface AdminProductPage {
  items: AdminProduct[];
  total: number;
  page: number;
  page_size: number;
  total_pages: number;
}
export interface ProductMedia {
  id: number;
  product_id: number;
  file_url: string;
  thumbnail_url: string | null;
  alt_text: string | null;
  media_type: "IMAGE" | "VIDEO";
  display_order: number;
  is_primary: boolean;
  created_at: string;
}

export interface ProductVariant {
  id: number;
  product_id: number;
  variant_code: string;
  color_theme: string | null;
  size: string | null;
  stock_quantity: number;
  low_stock_threshold: number;
  additional_price: number | null;
  created_at: string;
  updated_at: string;
}

export interface ProductCreateInput {
  category_id: number;
  name: string;
  description: string | null;
  price: number;
  weight: number | null;
  size_chart: string | null;
  is_featured: boolean;
  has_variants: boolean;
  initial_stock: number;
  low_stock_threshold: number;
}

export interface ProductUpdateInput {
  category_id?: number;
  name?: string;
  description?: string | null;
  price?: number;
  weight?: number | null;
  size_chart?: string | null;
  is_active?: boolean;
  is_featured?: boolean;
  has_variants?: boolean;
}

export interface VariantCreateInput {
  variant_code?: string;
  color_theme: string | null;
  size: string | null;
  stock_quantity: number;
  low_stock_threshold: number;
  additional_price: number | null;
}

export interface VariantUpdateInput {
  variant_code?: string;
  color_theme?: string | null;
  size?: string | null;
  stock_quantity?: number;
  low_stock_threshold?: number;
  additional_price?: number | null;
}

export interface UploadProductImageInput {
  productId: number;
  uri: string;
  fileName: string;
  mimeType: string;
  displayOrder: number;
  isPrimary: boolean;
  altText?: string;
}
export interface ProductVariantDraft {
  clientId: string;
  id?: number;
  variantCode: string;
  colorTheme: string;
  size: string;
  stockQuantity: string;
  lowStockThreshold: string;
  additionalPrice: string;
}
export interface ProductImageDraft {
  clientId: string;
  uri: string;
  fileName: string;
  mimeType: string;
  isPrimary: boolean;
}
