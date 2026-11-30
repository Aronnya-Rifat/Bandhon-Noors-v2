"use client";

import { useEffect, useRef, useState } from "react";

import AdminMediaManager, {
  type PreparedProductImage,
} from "@/components/admin/AdminMediaManager";
import AdminProductForm from "@/components/admin/AdminProductForm";
import AdminVariantDraftEditor, {
  type WebsiteVariantDraft,
} from "@/components/admin/AdminVariantDraftEditor";
import { ApiError } from "@/lib/api";
import { formatCurrency } from "@/lib/utils";
import {
  saveAdminProductEditor,
  getAdminProducts,
  getAdminProductVariants,
  updateAdminProduct,
  getAdminProductMedia,
} from "@/services/admin-service";
import { getCategories } from "@/services/category-service";
import { useAuthStore } from "@/store/auth-store";
import type { AdminProductCreate, AdminProductUpdate } from "@/types/admin";
import type { Category } from "@/types/category";
import type { Product } from "@/types/product";

export default function AdminProductsPage() {
  const editorRef = useRef<HTMLDivElement>(null);

  const token = useAuthStore((state) => state.token);

  const [products, setProducts] = useState<Product[]>([]);

  const [categories, setCategories] = useState<Category[]>([]);

  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [hasVariants, setHasVariants] = useState(false);
  const [pendingImages, setPendingImages] = useState<PreparedProductImage[]>(
    [],
  );
  const [editorKey, setEditorKey] = useState(0);
  const editorLoadId = useRef(0);
  const [loadingDraft, setLoadingDraft] = useState(false);
  const [draftLoadFailed, setDraftLoadFailed] = useState(false);
  const [variantDrafts, setVariantDrafts] = useState<WebsiteVariantDraft[]>([]);
  const [originalVariantIds, setOriginalVariantIds] = useState<number[]>([]);
  const [protectedStockIds, setProtectedStockIds] = useState<number[]>([]);
  const [removedPhotoIds, setRemovedPhotoIds] = useState<number[]>([]);
  const [photoOrderIds, setPhotoOrderIds] = useState<number[]>([]);
  const [selectedExistingPrimaryId, setSelectedExistingPrimaryId] = useState<
    number | null
  >(null);
  const [query, setQuery] = useState("");
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | null>(
    null,
  );

  const [page, setPage] = useState(1);

  const [totalProducts, setTotalProducts] = useState(0);

  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(true);

  const [isSaving, setIsSaving] = useState(false);

  const [workingProductId, setWorkingProductId] = useState<number | null>(null);

  const [error, setError] = useState<string | null>(null);

  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      return;
    }

    const accessToken = token;

    let cancelled = false;

    async function loadData() {
      try {
        const [productData, categoryData] = await Promise.all([
          getAdminProducts(accessToken, {
            page,
            query,
            categoryId: selectedCategoryId ?? undefined,
          }),
          getCategories(),
        ]);

        if (!cancelled) {
          setProducts(productData.items);

          setTotalProducts(productData.total);

          setTotalPages(productData.total_pages);

          if (page !== productData.page) {
            setPage(productData.page);
          }
          setCategories(categoryData);
        }
      } catch (requestError) {
        if (!cancelled) {
          setError(
            requestError instanceof ApiError
              ? requestError.message
              : "Unable to load products.",
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    void loadData();

    return () => {
      cancelled = true;
    };
  }, [token, page, query, selectedCategoryId]);

  function scrollToEditor() {
    window.setTimeout(() => {
      editorRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }, 0);
  }
  function clearPendingImages() {
    pendingImages.forEach((image) => {
      URL.revokeObjectURL(image.previewUrl);
    });

    setPendingImages([]);
  }
  function startNewProduct() {
    editorLoadId.current += 1;
    setLoadingDraft(false);
    setDraftLoadFailed(false);
    setVariantDrafts([]);
    setOriginalVariantIds([]);
    setProtectedStockIds([]);
    setRemovedPhotoIds([]);
    setPhotoOrderIds([]);
    setSelectedExistingPrimaryId(null);
    clearPendingImages();
    setEditingProduct(null);
    setEditorKey((current) => current + 1);
    setError(null);
    setMessage(null);
    scrollToEditor();
    setHasVariants(false);
  }
  async function startEditing(product: Product) {
    if (isSaving) return;

    const loadId = ++editorLoadId.current;
    clearPendingImages();
    setRemovedPhotoIds([]);
    setPhotoOrderIds([]);
    setSelectedExistingPrimaryId(null);
    setVariantDrafts([]);
    setOriginalVariantIds([]);
    setProtectedStockIds([]);
    setLoadingDraft(true);
    setDraftLoadFailed(false);
    setEditingProduct(product);
    setHasVariants(product.has_variants);
    setEditorKey((current) => current + 1);
    setError(null);
    setMessage(null);
    scrollToEditor();

    try {
      const rows = await getAdminProductVariants(product.id);
      if (loadId !== editorLoadId.current) return;

      const hasOptions = rows.some((row) =>
        Boolean(row.color_theme?.trim() || row.size?.trim()),
      );
      const ids = rows.map((row) => row.id);

      setOriginalVariantIds(ids);
      setProtectedStockIds(!product.has_variants && !hasOptions ? ids : []);
      setHasVariants(product.has_variants || hasOptions);
      setVariantDrafts(
        rows.map((row) => ({
          key: `saved-${row.id}`,
          id: row.id,
          code: row.variant_code,
          color: row.color_theme ?? "",
          size: row.size ?? "",
          stock: String(row.stock_quantity),
          threshold: String(row.low_stock_threshold),
          additionalPrice:
            row.additional_price === null ? "" : String(row.additional_price),
        })),
      );
    } catch {
      if (loadId !== editorLoadId.current) return;
      setDraftLoadFailed(true);
      setError("Unable to load variants. Reopen the product before saving.");
    } finally {
      if (loadId === editorLoadId.current) setLoadingDraft(false);
    }
  }

  async function saveProduct(data: AdminProductCreate | AdminProductUpdate) {
    if (!token || isSaving || loadingDraft || draftLoadFailed) return;

    setError(null);
    setMessage(null);
    setIsSaving(true);

    try {
      const rows = hasVariants ? variantDrafts : [];
      const retainedIds = new Set(rows.map((row) => row.id));
      const deleteVariantIds = hasVariants
        ? originalVariantIds.filter((id) => !retainedIds.has(id))
        : [];

      if (editingProduct?.has_variants && !hasVariants) {
        throw new Error(
          "Keep variants enabled when editing this variant product.",
        );
      }

      if (hasVariants && rows.length === 0) {
        throw new Error("Add at least one variant.");
      }

      if (hasVariants && protectedStockIds.some((id) => !retainedIds.has(id))) {
        throw new Error(
          "Keep the existing stock row and give it a size or color.",
        );
      }

      const variantChanges = rows.map((row) => {
        const stock = Number(row.stock);
        const threshold = Number(row.threshold);
        const additionalPrice = row.additionalPrice.trim()
          ? Number(row.additionalPrice)
          : null;

        if (!row.color.trim() && !row.size.trim()) {
          throw new Error("Enter a color or size for each variant.");
        }
        if (
          !row.stock.trim() ||
          !row.threshold.trim() ||
          !Number.isSafeInteger(stock) ||
          stock < 0 ||
          !Number.isSafeInteger(threshold) ||
          threshold < 0 ||
          (additionalPrice !== null && !Number.isFinite(additionalPrice))
        ) {
          throw new Error(
            "Check the stock, threshold, and additional price for each variant.",
          );
        }

        return {
          id: row.id,
          changes: {
            variant_code: row.code.trim() || undefined,
            color_theme: row.color.trim() || null,
            size: row.size.trim() || null,
            stock_quantity: stock,
            low_stock_threshold: threshold,
            additional_price: additionalPrice,
          },
        };
      });

      const hasPhotoChanges =
        pendingImages.length > 0 ||
        removedPhotoIds.length > 0 ||
        photoOrderIds.length > 0 ||
        selectedExistingPrimaryId !== null;

      const media =
        editingProduct && hasPhotoChanges
          ? await getAdminProductMedia(editingProduct.id)
          : [];

      const remainingMedia = media.filter(
        (item) => !removedPhotoIds.includes(item.id),
      );
      const orderById = new Map(photoOrderIds.map((id, index) => [id, index]));

      if (photoOrderIds.length > 0) {
        remainingMedia.sort(
          (a, b) =>
            (orderById.get(a.id) ?? Number.MAX_SAFE_INTEGER) -
            (orderById.get(b.id) ?? Number.MAX_SAFE_INTEGER),
        );
      }

      const imageUpdates =
        photoOrderIds.length > 0
          ? remainingMedia.flatMap((item, index) =>
              item.display_order === index
                ? []
                : [
                    {
                      id: item.id,
                      display_order: index,
                      alt_text: item.alt_text,
                    },
                  ],
            )
          : [];

      const nextOrder =
        photoOrderIds.length > 0
          ? remainingMedia.length
          : Math.max(-1, ...remainingMedia.map((item) => item.display_order)) +
            1;
      const files = new Map<string, File>();

      const newImages = pendingImages.map((image, index) => {
        const fileKey = `image_${index}`;
        files.set(fileKey, image.file);
        return {
          file_key: fileKey,
          display_order: nextOrder + index,
          alt_text:
            image.altText.trim() || data.name || editingProduct?.name || null,
        };
      });

      const primaryIndex = pendingImages.findIndex((image) => image.isPrimary);
      let primaryImage: { file_key: string } | { media_id: number } | undefined;

      if (primaryIndex >= 0) {
        primaryImage = { file_key: newImages[primaryIndex].file_key };
      } else if (
        selectedExistingPrimaryId !== null &&
        remainingMedia.some((item) => item.id === selectedExistingPrimaryId)
      ) {
        primaryImage = { media_id: selectedExistingPrimaryId };
      } else if (!remainingMedia.some((item) => item.is_primary)) {
        if (remainingMedia[0])
          primaryImage = { media_id: remainingMedia[0].id };
        else if (newImages[0])
          primaryImage = { file_key: newImages[0].file_key };
      }

      const savedProduct = await saveAdminProductEditor(
        token,
        editingProduct?.id ?? null,
        {
          product: { ...data, has_variants: hasVariants },
          new_variants: variantChanges
            .filter((row) => row.id === undefined)
            .map((row) => row.changes),
          variant_updates: variantChanges.flatMap((row) =>
            row.id === undefined ? [] : [{ id: row.id, changes: row.changes }],
          ),
          delete_variant_ids: deleteVariantIds,
          delete_image_ids: removedPhotoIds,
          image_updates: imageUpdates,
          new_images: newImages,
          primary_image: primaryImage,
        },
        files,
      );
      setProducts((items) => {
        const productExists = items.some((item) => item.id === savedProduct.id);

        if (!productExists) {
          return [savedProduct, ...items];
        }

        return items.map((item) =>
          item.id === savedProduct.id ? savedProduct : item,
        );
      });

      startNewProduct();
      setMessage(editingProduct ? "Product updated." : "Product created.");
    } catch (requestError) {
      setError(
        requestError instanceof ApiError
          ? requestError.message
          : "Unable to save the product.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  async function toggleProduct(product: Product, update: AdminProductUpdate) {
    if (!token) {
      return;
    }

    setWorkingProductId(product.id);

    try {
      const updated = await updateAdminProduct(token, product.id, update);

      setProducts((items) =>
        items.map((item) => (item.id === updated.id ? updated : item)),
      );

      if (editingProduct?.id === updated.id) {
        setEditingProduct(updated);
      }
    } catch (requestError) {
      setError(
        requestError instanceof ApiError
          ? requestError.message
          : "Unable to update the product.",
      );
    } finally {
      setWorkingProductId(null);
    }
  }
  function getProductCategory(product: Product) {
    const assignedCategory = categories.find(
      (category) => category.id === product.category_id,
    );

    if (!assignedCategory) {
      return {
        categoryName: "Unknown",
        subcategoryName: "—",
      };
    }

    if (assignedCategory.parent_id === null) {
      return {
        categoryName: assignedCategory.name,
        subcategoryName: "—",
      };
    }

    const parentCategory = categories.find(
      (category) => category.id === assignedCategory.parent_id,
    );

    return {
      categoryName: parentCategory?.name ?? "Unknown",
      subcategoryName: assignedCategory.name,
    };
  }
  return (
    <main className="container py-10">
      <div ref={editorRef} className="scroll-mt-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-300 pb-4">
          <div>
            <h1 className="text-2xl font-semibold text-gray-900">
              Product Management
            </h1>

            <p className="mt-1 text-sm text-gray-500">
              {editingProduct
                ? `Editing ${editingProduct.product_code}`
                : "Create a new product"}
            </p>
          </div>

          <button
            type="button"
            onClick={startNewProduct}
            className="bg-gray-800 px-5 py-2 text-sm text-white"
          >
            New Product
          </button>
        </div>

        {message && (
          <p className="mt-4 border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-700">
            {message}
          </p>
        )}

        <div
          className="
            mt-5
            grid
            grid-cols-[minmax(0,3fr)_minmax(0,2fr)]
            items-stretch
            gap-5
          "
        >
          <div className="min-w-0">
            <AdminProductForm
              key={`${editorKey}-${editingProduct?.id ?? "new"}`}
              product={editingProduct ?? undefined}
              categories={categories}
              isSubmitting={isSaving}
              error={error}
              hasVariants={hasVariants}
              onHasVariantsChange={setHasVariants}
              onSubmit={saveProduct}
            />
          </div>

          <div className="min-w-0">
            <AdminMediaManager
              key={`media-${editingProduct?.id ?? "new"}-${editorKey}`}
              productId={editingProduct?.id}
              pendingImages={pendingImages}
              onPendingImagesChange={setPendingImages}
              onExistingPhotoOrderChange={setPhotoOrderIds}
              selectedExistingPrimaryId={selectedExistingPrimaryId}
              onSelectExistingPrimary={(id) => {
                setSelectedExistingPrimaryId(id);
                setPendingImages((images) =>
                  images.map((image) => ({ ...image, isPrimary: false })),
                );
              }}
              onQueueMediaRemoval={(mediaId) =>
                setRemovedPhotoIds((ids) => [...new Set([...ids, mediaId])])
              }
              disabled={isSaving}
            />
          </div>
        </div>

        <div className="mt-5">
          {loadingDraft ? (
            <p className="text-sm text-gray-600">Loading saved variants…</p>
          ) : !draftLoadFailed && hasVariants ? (
            <AdminVariantDraftEditor
              variants={variantDrafts}
              onChange={setVariantDrafts}
              disabled={isSaving}
            />
          ) : (
            <p className="text-sm text-gray-600">
              Enable “This product has variants” to add sizes, colors, and stock
              quantities.
            </p>
          )}
        </div>
      </div>
      <div className="mt-5 flex justify-end rounded-2xl border border-purple-100 bg-white p-5 shadow-sm">
        <button
          type="submit"
          form="admin-product-form"
          disabled={isSaving}
          className="
              min-w-56
              rounded-xl
              bg-purple-700
              px-8
              py-3
              font-semibold
              text-white
              transition
              hover:bg-purple-800
              disabled:cursor-not-allowed
              disabled:opacity-50
            "
        >
          {isSaving
            ? "Saving product..."
            : editingProduct
              ? "Update Product"
              : "Create Product"}
        </button>
      </div>
      <section className="mt-12 border-t border-gray-300 pt-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-xl font-semibold text-gray-900">
            Existing Products
          </h2>
          <div className="flex w-full flex-wrap gap-3 md:w-auto">
            <select
              value={selectedCategoryId ?? ""}
              onChange={(event) => {
                setSelectedCategoryId(
                  event.target.value ? Number(event.target.value) : null,
                );

                setPage(1);
              }}
              className="w-full border bg-white px-4 py-2 md:w-56"
            >
              <option value="">All categories</option>

              {categories
                .filter((category) => category.parent_id === null)
                .map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
            </select>

            <input
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);

                setPage(1);
              }}
              placeholder="Search name or code"
              className="w-full border bg-white px-4 py-2 md:w-80"
            />
          </div>
        </div>

        {isLoading ? (
          <p className="mt-6 text-gray-500">Loading products...</p>
        ) : (
          <div className="mt-5 overflow-x-auto border border-gray-200 bg-white">
            <table className="w-full min-w-[1050px] text-left text-sm">
              <thead className="border-b bg-gray-100 text-gray-600">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Code</th>
                  <th className="px-4 py-3">Category</th>

                  <th className="px-4 py-3">Subcategory</th>
                  <th className="px-4 py-3">Price</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Featured</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>

              <tbody>
                {products.map((product) => (
                  <tr key={product.id} className="border-b border-gray-100">
                    <td className="px-4 py-3 font-medium">{product.name}</td>

                    <td className="px-4 py-3">{product.product_code}</td>
                    <td className="px-4 py-3">
                      {getProductCategory(product).categoryName}
                    </td>

                    <td className="px-4 py-3">
                      {getProductCategory(product).subcategoryName}
                    </td>
                    <td className="px-4 py-3">
                      {formatCurrency(product.price)}
                    </td>

                    <td className="px-4 py-3">
                      {product.is_active ? "Active" : "Inactive"}
                    </td>

                    <td className="px-4 py-3">
                      {product.is_featured ? "Yes" : "No"}
                    </td>

                    <td className="px-4 py-3">
                      <div className="flex gap-3">
                        <button
                          type="button"
                          onClick={() => void startEditing(product)}
                          className="text-blue-600"
                        >
                          Edit
                        </button>

                        <button
                          type="button"
                          disabled={workingProductId === product.id}
                          onClick={() =>
                            void toggleProduct(product, {
                              is_featured: !product.is_featured,
                            })
                          }
                          className="text-pink-600"
                        >
                          {product.is_featured ? "Unfeature" : "Feature"}
                        </button>

                        <button
                          type="button"
                          disabled={workingProductId === product.id}
                          onClick={() =>
                            void toggleProduct(product, {
                              is_active: !product.is_active,
                            })
                          }
                          className="text-red-600"
                        >
                          {product.is_active ? "Deactivate" : "Activate"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
              <p className="text-sm text-gray-500">
                {totalProducts === 0
                  ? "No products found"
                  : `${totalProducts} products · Page ${page} of ${totalPages}`}
              </p>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((current) => Math.max(1, current - 1))}
                  className="border px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>

                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() =>
                    setPage((current) => Math.min(totalPages, current + 1))
                  }
                  className="border px-4 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}
