import { apiRequest } from "@/lib/api";
import {
  HomepageContent,
  HomepageContentUpdate,
  HomepageImageDraft,
} from "@/types/homepage";

export function getAdminHomepageContent(
  token: string,
) {
  return apiRequest<
    HomepageContent[]
  >(
    "/admin/homepage",
    {
      token,
    },
  );
}

export function uploadAdminHeroImage(
  token: string,
  image: HomepageImageDraft,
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

  return apiRequest<HomepageContent>(
    "/admin/homepage",
    {
      method: "POST",
      token,
      body: formData,
    },
  );
}

export function updateAdminHomepageContent(
  token: string,
  contentId: number,
  update: HomepageContentUpdate,
) {
  return apiRequest<HomepageContent>(
    `/admin/homepage/${contentId}`,
    {
      method: "PUT",
      token,
      body: JSON.stringify(update),
    },
  );
}

export function deleteAdminHomepageContent(
  token: string,
  contentId: number,
) {
  return apiRequest<{
    message: string;
  }>(
    `/admin/homepage/${contentId}`,
    {
      method: "DELETE",
      token,
    },
  );
}

export function reorderAdminHomepageContent(
  token: string,
  ids: number[],
) {
  return apiRequest<
    HomepageContent[]
  >(
    "/admin/homepage/reorder",
    {
      method: "PUT",
      token,
      body: JSON.stringify(ids),
    },
  );
}
