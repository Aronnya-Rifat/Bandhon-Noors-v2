import { File } from "expo-file-system";

import { apiRequest } from "@/lib/api";
import type {
  AdminProduct,
  ProductCreateInput,
  ProductImageDraft,
  ProductUpdateInput,
  VariantCreateInput,
  VariantUpdateInput,
} from "@/types/product";

interface ProductEditorPayload {
  product: ProductCreateInput | ProductUpdateInput;
  new_variants: VariantCreateInput[];
  variant_updates: { id: number; changes: VariantUpdateInput }[];
  delete_variant_ids: number[];
  delete_image_ids: number[];
  image_updates: {
    id: number;
    display_order: number;
    alt_text: string | null;
  }[];
  new_images: {
    file_key: string;
    display_order: number;
    alt_text: string;
  }[];
  primary_image?: { file_key: string } | { media_id: number };
}

export function saveProductEditor(
  token: string,
  productId: number | undefined,
  payload: ProductEditorPayload,
  photos: ProductImageDraft[],
) {
  const endpoint =
    productId === undefined
      ? "/admin/product-editor"
      : `/admin/product-editor/${productId}`;
  const method = productId === undefined ? "POST" : "PATCH";

  if (photos.length === 0) {
    return apiRequest<AdminProduct>(endpoint, {
      method,
      token,
      body: JSON.stringify(payload),
    });
  }

  const form = new FormData();
  form.append("payload", JSON.stringify(payload));

  for (const [index, photo] of photos.entries()) {
    form.append(payload.new_images[index].file_key, new File(photo.uri));
  }

  return apiRequest<AdminProduct>(endpoint, {
    method,
    token,
    body: form,
  });
}
