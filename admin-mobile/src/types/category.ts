export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  image_url: string | null;
  parent_id: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface OrderedCategory {
  id: number;
  name: string;
  displayName: string;
  parent_id: number | null;
  is_active: boolean;
}
export interface CategoryCreateInput {
  name: string;
  slug: string;
  description: string | null;
  parent_id: number | null;
}

export interface CategoryUpdateInput {
  name?: string;
  slug?: string;
  description?: string | null;
  parent_id?: number;
  is_active?: boolean;
}

export interface CategoryImageDraft {
  uri: string;
  fileName: string;
  mimeType: string;
}
