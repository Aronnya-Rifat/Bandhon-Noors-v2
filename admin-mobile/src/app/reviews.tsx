import React from "react";
import {
  MaterialCommunityIcons,
} from "@expo/vector-icons";
import {
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { router } from "expo-router";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  SafeAreaView as SafeAreaContainer,
} from "react-native-safe-area-context";

import { colors } from "@/constants/theme";
import { useAuth } from "@/providers/AuthProvider";
import {
  getAdminReviews,
  updateAdminReviewVisibility,
} from "@/services/review-service";
import {
  AdminReview,
  ReviewVisibility,
} from "@/types/review";

const filters: {
  value: ReviewVisibility;
  label: string;
}[] = [
  {
    value: "",
    label: "All",
  },
  {
    value: "visible",
    label: "Visible",
  },
  {
    value: "hidden",
    label: "Hidden",
  },
];

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString();
}

export default function ReviewsScreen() {
  const { token } = useAuth();
  const queryClient = useQueryClient();

  const [page, setPage] =
    React.useState(1);

  const [
    visibility,
    setVisibility,
  ] =
    React.useState<ReviewVisibility>(
      "",
    );

  const [
    updatingReviewId,
    setUpdatingReviewId,
  ] =
    React.useState<number | null>(
      null,
    );

  const [error, setError] =
    React.useState<string | null>(
      null,
    );

  const reviewsQuery = useQuery({
    queryKey: [
      "admin-reviews",
      page,
      visibility,
    ],
    queryFn: () =>
      getAdminReviews(token!, {
        page,
        visibility:
          visibility || undefined,
      }),
    enabled: Boolean(token),
  });

  const reviews =
    reviewsQuery.data?.items ?? [];

  async function changeVisibility(
    review: AdminReview,
  ) {
    if (!token) {
      return;
    }

    try {
      setUpdatingReviewId(
        review.id,
      );
      setError(null);

      await updateAdminReviewVisibility(
        token,
        review.id,
        !review.is_visible,
      );

      await queryClient.invalidateQueries(
        {
          queryKey: [
            "admin-reviews",
          ],
        },
      );
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to update the review.",
      );
    } finally {
      setUpdatingReviewId(null);
    }
  }

  function requestVisibilityChange(
    review: AdminReview,
  ) {
    const action =
      review.is_visible
        ? "hide"
        : "restore";

    Alert.alert(
      review.is_visible
        ? "Hide review"
        : "Restore review",
      review.is_visible
        ? "Hide this review from the public product page?"
        : "Make this review visible on the public product page?",
      [
        {
          text: "Back",
          style: "cancel",
        },
        {
          text:
            action === "hide"
              ? "Hide"
              : "Restore",
          style:
            action === "hide"
              ? "destructive"
              : "default",
          onPress: () => {
            void changeVisibility(
              review,
            );
          },
        },
      ],
    );
  }

  function renderStars(rating: number) {
    return (
      <View style={styles.starRow}>
        {Array.from(
          {
            length: 5,
          },
          (_, index) => (
            <MaterialCommunityIcons
              key={index}
              name={
                index < rating
                  ? "star"
                  : "star-outline"
              }
              size={19}
              color={
                index < rating
                  ? "#F59E0B"
                  : colors.textMuted
              }
            />
          ),
        )}
      </View>
    );
  }

  function renderReview({
    item,
  }: {
    item: AdminReview;
  }) {
    const isUpdating =
      updatingReviewId === item.id;

    return (
      <View style={styles.reviewCard}>
        <View
          style={styles.cardHeader}
        >
          <View
            style={styles.productIcon}
          >
            <MaterialCommunityIcons
              name="shopping-outline"
              size={24}
              color={colors.primary}
            />
          </View>

          <View style={{ flex: 1 }}>
            <Text
              style={
                styles.productName
              }
              numberOfLines={2}
            >
              {item.product_name}
            </Text>

            <Text
              style={
                styles.orderReference
              }
            >
              Order #{item.order_id}
            </Text>
          </View>

          <View
            style={[
              styles.visibilityBadge,
              item.is_visible
                ? styles.visibleBadge
                : styles.hiddenBadge,
            ]}
          >
            <MaterialCommunityIcons
              name={
                item.is_visible
                  ? "eye-outline"
                  : "eye-off-outline"
              }
              size={13}
              color={
                item.is_visible
                  ? colors.success
                  : colors.danger
              }
            />

            <Text
              style={[
                styles.visibilityText,
                item.is_visible
                  ? styles.visibleText
                  : styles.hiddenText,
              ]}
            >
              {item.is_visible
                ? "VISIBLE"
                : "HIDDEN"}
            </Text>
          </View>
        </View>

        <View
          style={styles.customerRow}
        >
          <View
            style={
              styles.customerAvatar
            }
          >
            <MaterialCommunityIcons
              name="account-outline"
              size={19}
              color={colors.primary}
            />
          </View>

          <View style={{ flex: 1 }}>
            <Text
              style={
                styles.customerName
              }
            >
              {item.customer_name}
            </Text>

            <Text
              style={
                styles.reviewDate
              }
            >
              {formatDate(
                item.created_at,
              )}
            </Text>
          </View>

          {renderStars(item.rating)}
        </View>

        <View
          style={styles.commentBox}
        >
          <MaterialCommunityIcons
            name="format-quote-open"
            size={19}
            color={colors.primary}
          />

          <Text
            style={styles.comment}
          >
            {item.comment}
          </Text>
        </View>

        <Pressable
          disabled={isUpdating}
          onPress={() =>
            requestVisibilityChange(
              item,
            )
          }
          style={[
            styles.visibilityButton,
            item.is_visible
              ? styles.hideButton
              : styles.restoreButton,
            isUpdating &&
              styles.disabledButton,
          ]}
        >
          {isUpdating ? (
            <ActivityIndicator
              size="small"
              color={
                item.is_visible
                  ? colors.danger
                  : "#FFFFFF"
              }
            />
          ) : (
            <>
              <MaterialCommunityIcons
                name={
                  item.is_visible
                    ? "eye-off-outline"
                    : "eye-outline"
                }
                size={18}
                color={
                  item.is_visible
                    ? colors.danger
                    : "#FFFFFF"
                }
              />

              <Text
                style={
                  item.is_visible
                    ? styles.hideButtonText
                    : styles.restoreButtonText
                }
              >
                {item.is_visible
                  ? "Hide Review"
                  : "Restore Review"}
              </Text>
            </>
          )}
        </Pressable>
      </View>
    );
  }

  return (
    <SafeAreaContainer
      style={styles.safeArea}
      edges={[
        "top",
        "bottom",
        "left",
        "right",
      ]}
    >
      <View style={styles.header}>
        <Pressable
          onPress={() =>
            router.back()
          }
          style={styles.backButton}
        >
          <MaterialCommunityIcons
            name="arrow-left"
            size={24}
            color={colors.text}
          />
        </Pressable>

        <View style={{ flex: 1 }}>
          <Text style={styles.title}>
            Reviews
          </Text>

          <Text style={styles.subtitle}>
            Moderate product reviews
          </Text>
        </View>

        <View style={styles.totalBox}>
          <Text
            style={styles.totalValue}
          >
            {reviewsQuery.data
              ?.total ?? 0}
          </Text>

          <Text
            style={styles.totalLabel}
          >
            Total
          </Text>
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={
          false
        }
        contentContainerStyle={
          styles.filterRow
        }
      >
        {filters.map((filter) => {
          const active =
            visibility ===
            filter.value;

          return (
            <Pressable
              key={
                filter.value ||
                "all"
              }
              onPress={() => {
                setVisibility(
                  filter.value,
                );
                setPage(1);
              }}
              style={[
                styles.filterButton,
                active &&
                  styles.activeFilter,
              ]}
            >
              <Text
                style={[
                  styles.filterText,
                  active &&
                    styles.activeFilterText,
                ]}
              >
                {filter.label}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {error ? (
        <View style={styles.errorBox}>
          <Text
            style={styles.errorText}
          >
            {error}
          </Text>

          <Pressable
            onPress={() =>
              setError(null)
            }
          >
            <MaterialCommunityIcons
              name="close"
              size={18}
              color={colors.danger}
            />
          </Pressable>
        </View>
      ) : null}

      <Text style={styles.pageSummary}>
        Page {page} of{" "}
        {reviewsQuery.data
          ?.total_pages ?? 1}
      </Text>

      {reviewsQuery.isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator
            size="large"
            color={colors.primary}
          />
        </View>
      ) : reviewsQuery.isError ? (
        <View style={styles.center}>
          <MaterialCommunityIcons
            name="alert-circle-outline"
            size={44}
            color={colors.danger}
          />

          <Text
            style={styles.errorTitle}
          >
            Reviews could not be loaded
          </Text>

          <Pressable
            onPress={() =>
              void reviewsQuery.refetch()
            }
            style={styles.retryButton}
          >
            <Text
              style={styles.retryText}
            >
              Try again
            </Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={reviews}
          keyExtractor={(item) =>
            String(item.id)
          }
          renderItem={renderReview}
          contentContainerStyle={
            styles.listContent
          }
          ItemSeparatorComponent={() => (
            <View
              style={styles.separator}
            />
          )}
          refreshControl={
            <RefreshControl
              refreshing={
                reviewsQuery.isRefetching
              }
              onRefresh={() =>
                void reviewsQuery.refetch()
              }
              colors={[colors.primary]}
            />
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <MaterialCommunityIcons
                name="star-off-outline"
                size={45}
                color={colors.textMuted}
              />

              <Text
                style={styles.emptyTitle}
              >
                No reviews found
              </Text>
            </View>
          }
          ListFooterComponent={
            <View
              style={styles.pagination}
            >
              <Pressable
                disabled={page <= 1}
                onPress={() =>
                  setPage((current) =>
                    Math.max(
                      1,
                      current - 1,
                    ),
                  )
                }
                style={[
                  styles.pageButton,
                  page <= 1 &&
                    styles.disabledButton,
                ]}
              >
                <MaterialCommunityIcons
                  name="chevron-left"
                  size={20}
                  color={colors.primary}
                />

                <Text
                  style={
                    styles.pageButtonText
                  }
                >
                  Previous
                </Text>
              </Pressable>

              <Text
                style={styles.pageText}
              >
                {page} /{" "}
                {reviewsQuery.data
                  ?.total_pages ?? 1}
              </Text>

              <Pressable
                disabled={
                  page >=
                  (reviewsQuery.data
                    ?.total_pages ?? 1)
                }
                onPress={() =>
                  setPage((current) =>
                    Math.min(
                      reviewsQuery.data
                        ?.total_pages ??
                        current,
                      current + 1,
                    ),
                  )
                }
                style={[
                  styles.pageButton,
                  page >=
                    (reviewsQuery.data
                      ?.total_pages ?? 1) &&
                    styles.disabledButton,
                ]}
              >
                <Text
                  style={
                    styles.pageButtonText
                  }
                >
                  Next
                </Text>

                <MaterialCommunityIcons
                  name="chevron-right"
                  size={20}
                  color={colors.primary}
                />
              </Pressable>
            </View>
          }
        />
      )}
    </SafeAreaContainer>
  );
}



const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    minHeight: 76,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    paddingHorizontal: 18,
  },
  backButton: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 13,
    backgroundColor: colors.primarySoft,
  },
  title: {
    color: colors.text,
    fontSize: 24,
    fontWeight: "800",
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 10,
    marginTop: 2,
  },
  totalBox: {
    minWidth: 52,
    alignItems: "center",
    padding: 7,
    borderRadius: 12,
    backgroundColor: colors.primary,
  },
  totalValue: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "800",
  },
  totalLabel: {
    color: colors.onPrimaryMuted,
    fontSize: 8,
    fontWeight: "700",
  },
  filterRow: {
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  filterButton: {
    minWidth: 88,
    minHeight: 37,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 11,
    backgroundColor: colors.surface,
  },
  activeFilter: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  filterText: {
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: "800",
  },
  activeFilterText: {
    color: "#FFFFFF",
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 18,
    marginBottom: 8,
    padding: 11,
    borderRadius: 11,
    backgroundColor: "#FEE2E2",
  },
  errorText: {
    flex: 1,
    color: colors.danger,
    fontSize: 10,
  },
  pageSummary: {
    color: colors.textMuted,
    fontSize: 10,
    marginHorizontal: 20,
    marginBottom: 10,
  },
  listContent: {
    paddingHorizontal: 18,
    paddingBottom: 25,
  },
  separator: {
    height: 11,
  },
  reviewCard: {
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 17,
    backgroundColor: colors.surface,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  productIcon: {
    width: 45,
    height: 45,
    flexShrink: 0,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 13,
    backgroundColor: colors.primarySoft,
  },
  productName: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "800",
    lineHeight: 18,
  },
  orderReference: {
    color: colors.textMuted,
    fontSize: 9,
    marginTop: 3,
  },
  visibilityBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 7,
    paddingVertical: 5,
    borderRadius: 8,
  },
  visibleBadge: {
    backgroundColor: "#DCFCE7",
  },
  hiddenBadge: {
    backgroundColor: "#FEE2E2",
  },
  visibilityText: {
    fontSize: 7,
    fontWeight: "900",
  },
  visibleText: {
    color: colors.success,
  },
  hiddenText: {
    color: colors.danger,
  },
  customerRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 13,
  },
  customerAvatar: {
    width: 35,
    height: 35,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 11,
    backgroundColor: colors.primarySoft,
  },
  customerName: {
    color: colors.text,
    fontSize: 11,
    fontWeight: "800",
  },
  reviewDate: {
    color: colors.textMuted,
    fontSize: 8,
    marginTop: 2,
  },
  starRow: {
    flexDirection: "row",
  },
  commentBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 7,
    padding: 12,
    marginTop: 13,
    borderRadius: 12,
    backgroundColor: colors.background,
  },
  comment: {
    flex: 1,
    color: colors.text,
    fontSize: 11,
    lineHeight: 17,
  },
  visibilityButton: {
    minHeight: 41,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 13,
    borderRadius: 11,
  },
  hideButton: {
    borderWidth: 1,
    borderColor: colors.danger,
    backgroundColor: "#FFFFFF",
  },
  restoreButton: {
    backgroundColor: colors.primary,
  },
  hideButtonText: {
    color: colors.danger,
    fontSize: 11,
    fontWeight: "800",
  },
  restoreButtonText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "800",
  },
  disabledButton: {
    opacity: 0.42,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 25,
  },
  errorTitle: {
    color: colors.text,
    fontWeight: "800",
    marginTop: 10,
    textAlign: "center",
  },
  retryButton: {
    marginTop: 14,
    paddingHorizontal: 17,
    paddingVertical: 10,
    borderRadius: 11,
    backgroundColor: colors.primary,
  },
  retryText: {
    color: "#FFFFFF",
    fontWeight: "800",
  },
  empty: {
    alignItems: "center",
    paddingVertical: 65,
  },
  emptyTitle: {
    color: colors.text,
    fontWeight: "800",
    marginTop: 10,
  },
  pagination: {
    minHeight: 75,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  pageButton: {
    minHeight: 39,
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    backgroundColor: colors.surface,
  },
  pageButtonText: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: "800",
  },
  pageText: {
    color: colors.textMuted,
    fontSize: 10,
    fontWeight: "700",
  },
});
