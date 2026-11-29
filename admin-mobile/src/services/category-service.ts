import { apiRequest } from "@/lib/api";
import {
  Category,
  CategoryCreateInput,
  CategoryUpdateInput,
  OrderedCategory,
} from "@/types/category";

export function getCategories() {
  return apiRequest<Category[]>(
    "/categories",
  );
}

export function orderCategories(
  categories: Category[],
): OrderedCategory[] {
  const activeCategories =
    categories.filter(
      (category) => category.is_active,
    );

  const mainCategories =
    activeCategories
      .filter(
        (category) =>
          category.parent_id === null,
      )
      .sort(
        (first, second) =>
          first.id - second.id,
      );

  const ordered: OrderedCategory[] = [];

  for (const mainCategory of mainCategories) {
    ordered.push({
      id: mainCategory.id,
      name: mainCategory.name,
      displayName: mainCategory.name,
      parent_id: null,
      is_active: true,
    });

    const children =
      activeCategories
        .filter(
          (category) =>
            category.parent_id ===
            mainCategory.id,
        )
        .sort(
          (first, second) =>
            first.id - second.id,
        );

    for (const child of children) {
      ordered.push({
        id: child.id,
        name: child.name,
        displayName:
          `  └ ${child.name}`,
        parent_id:
          child.parent_id,
        is_active: true,
      });
    }
  }

  return ordered;
}
export function createCategory(
  token: string,
  data: CategoryCreateInput,
) {
  return apiRequest<Category>(
    "/admin/categories",
    {
      method: "POST",
      token,
      body: JSON.stringify(data),
    },
  );
}

export function updateCategory(
  token: string,
  categoryId: number,
  data: CategoryUpdateInput,
) {
  return apiRequest<Category>(
    `/admin/categories/${categoryId}`,
    {
      method: "PUT",
      token,
      body: JSON.stringify(data),
    },
  );
}

export function deactivateCategory(
  token: string,
  categoryId: number,
) {
  return apiRequest<Category>(
    `/admin/categories/${categoryId}`,
    {
      method: "DELETE",
      token,
    },
  );
}

export function uploadCategoryImage(
  token: string,
  categoryId: number,
  image: {
    uri: string;
    fileName: string;
    mimeType: string;
  },
) {
  const formData = new FormData();

  formData.append(
    "file",
    {
      uri: image.uri,
      name: image.fileName,
      type: image.mimeType,
    } as unknown as Blob,
  );

  return apiRequest<Category>(
    `/admin/categories/${categoryId}/image`,
    {
      method: "POST",
      token,
      body: formData,
    },
  );
}
