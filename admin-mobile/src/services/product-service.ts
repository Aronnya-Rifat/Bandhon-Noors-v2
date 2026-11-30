import { FileSystemUploadType, uploadAsync } from "expo-file-system/legacy";

import { API_URL, ApiError, apiRequest } from "@/lib/api";
import {
  AdminProduct,
  AdminProductPage,
  ProductCreateInput,
  ProductMedia,
  ProductUpdateInput,
  ProductVariant,
  UploadProductImageInput,
  VariantCreateInput,
  VariantUpdateInput,
} from "@/types/product";

interface ProductListOptions {
  token: string;
  page: number;
  query?: string;
}

export function getAdminProducts({
  token,
  page,
  query,
}: ProductListOptions) {
  const parameters =
    new URLSearchParams({
      page: String(page),
      page_size: "50",
    });

  if (query?.trim()) {
    parameters.set(
      "query",
      query.trim(),
    );
  }

  return apiRequest<AdminProductPage>(
    `/admin/products?${parameters.toString()}`,
    {
      token,
    },
  );
}

export function setProductFeatured(
  token: string,
  productId: number,
  isFeatured: boolean,
) {
  return apiRequest<AdminProduct>(
    `/admin/products/${productId}`,
    {
      method: "PUT",
      token,
      body: JSON.stringify({
        is_featured: isFeatured,
      }),
    },
  );
}

export function getAdminProduct(
  token: string,
  productId: number,
) {
  return apiRequest<AdminProduct>(
    `/admin/products/${productId}`,
    {
      token,
    },
  );
}

export function createProduct(
  token: string,
  data: ProductCreateInput,
) {
  return apiRequest<AdminProduct>(
    "/admin/products",
    {
      method: "POST",
      token,
      body: JSON.stringify(data),
    },
  );
}

export function updateProduct(
  token: string,
  productId: number,
  data: ProductUpdateInput,
) {
  return apiRequest<AdminProduct>(
    `/admin/products/${productId}`,
    {
      method: "PUT",
      token,
      body: JSON.stringify(data),
    },
  );
}

export function getProductMedia(
  productId: number,
) {
  return apiRequest<ProductMedia[]>(
    `/products/${productId}/media`,
  );
}

export function getProductVariants(
  productId: number,
) {
  return apiRequest<ProductVariant[]>(
    `/products/${productId}/variants`,
  );
}

export function createProductVariant(
  token: string,
  productId: number,
  data: VariantCreateInput,
) {
  return apiRequest<ProductVariant>(
    `/admin/products/${productId}/variants`,
    {
      method: "POST",
      token,
      body: JSON.stringify(data),
    },
  );
}

export function updateProductVariant(
  token: string,
  variantId: number,
  data: VariantUpdateInput,
) {
  return apiRequest<ProductVariant>(
    `/admin/variants/${variantId}`,
    {
      method: "PUT",
      token,
      body: JSON.stringify(data),
    },
  );
}

export function deleteProductVariant(
  token: string,
  variantId: number,
) {
  return apiRequest<ProductVariant>(
    `/admin/variants/${variantId}`,
    {
      method: "DELETE",
      token,
    },
  );
}

export function deleteProductMedia(
  token: string,
  mediaId: number,
) {
  return apiRequest<ProductMedia>(
    `/admin/media/${mediaId}`,
    {
      method: "DELETE",
      token,
    },
  );
}

export async function uploadProductImage(
  token: string,
  input: UploadProductImageInput,
): Promise<ProductMedia> {
  if (!API_URL) {
    throw new ApiError("EXPO_PUBLIC_API_URL is not configured.", 500);
  }

  const parameters: Record<string, string> = {
    product_id: String(input.productId),
    display_order: String(input.displayOrder),
    is_primary: String(input.isPrimary),
  };

  if (input.altText) {
    parameters.alt_text = input.altText;
  }

  const response = await uploadAsync(
    `${API_URL}/admin/upload/product-image`,
    input.uri,
    {
      httpMethod: "POST",
      uploadType: FileSystemUploadType.MULTIPART,
      fieldName: "file",
      mimeType: input.mimeType,
      parameters,
      headers: { Authorization: `Bearer ${token}` },
    },
  );

  if (response.status < 200 || response.status >= 300) {
    let message = `Photo upload failed (HTTP ${response.status}).`;

    try {
      const body = JSON.parse(response.body);
      if (typeof body.detail === "string") {
        message = body.detail;
      }
    } catch {
      // Keep the HTTP error when the response isn't JSON.
    }

    throw new ApiError(message, response.status);
  }

  return JSON.parse(response.body) as ProductMedia;
}
