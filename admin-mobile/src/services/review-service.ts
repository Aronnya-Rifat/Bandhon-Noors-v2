import { apiRequest } from "@/lib/api";
import {
  AdminReviewPage,
  AdminReviewQuery,
  ReviewVisibilityResponse,
} from "@/types/review";

export function getAdminReviews(
  token: string,
  options: AdminReviewQuery = {},
) {
  const parameters =
    new URLSearchParams({
      page: String(
        options.page ?? 1,
      ),
      page_size: "50",
    });

  if (options.visibility) {
    parameters.set(
      "visibility",
      options.visibility,
    );
  }

  return apiRequest<AdminReviewPage>(
    `/admin/reviews?${parameters.toString()}`,
    {
      token,
    },
  );
}

export function updateAdminReviewVisibility(
  token: string,
  reviewId: number,
  isVisible: boolean,
) {
  return apiRequest<
    ReviewVisibilityResponse
  >(
    `/admin/reviews/${reviewId}/visibility?is_visible=${isVisible}`,
    {
      method: "PATCH",
      token,
    },
  );
}
