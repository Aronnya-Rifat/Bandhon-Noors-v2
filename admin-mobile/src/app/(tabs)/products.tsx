import {
  MaterialCommunityIcons,
} from "@expo/vector-icons";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { router } from "expo-router";
import {
  useEffect,
  useState,
} from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  SafeAreaView as SafeAreaContainer,
} from "react-native-safe-area-context";

import {
  AdminProductCard,
} from "@/components/product/AdminProductCard";
import { colors } from "@/constants/theme";
import { useAuth } from "@/providers/AuthProvider";
import {
  getAdminProducts,
  setProductFeatured,
} from "@/services/product-service";
import {
  AdminProduct,
} from "@/types/product";

export default function ProductsScreen() {
  const { token } = useAuth();
  const queryClient = useQueryClient();

  const [page, setPage] =
    useState(1);

  const [search, setSearch] =
    useState("");

  const [debouncedSearch, setDebouncedSearch] =
    useState("");

  const [updatingProductId, setUpdatingProductId] =
    useState<number | null>(null);

  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedSearch(
        search.trim(),
      );
      setPage(1);
    }, 350);

    return () => {
      clearTimeout(timeout);
    };
  }, [search]);

  const productsQuery = useQuery({
    queryKey: [
      "admin-products",
      page,
      debouncedSearch,
    ],
    queryFn: () =>
      getAdminProducts({
        token: token!,
        page,
        query: debouncedSearch,
      }),
    enabled: Boolean(token),
  });

  const featureMutation = useMutation({
    mutationFn: ({
      product,
    }: {
      product: AdminProduct;
    }) =>
      setProductFeatured(
        token!,
        product.id,
        !product.is_featured,
      ),
    onMutate: ({ product }) => {
      setUpdatingProductId(
        product.id,
      );
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: [
          "admin-products",
        ],
      });
    },
    onSettled: () => {
      setUpdatingProductId(null);
    },
  });

  const pageData =
    productsQuery.data;

  return (
    <SafeAreaContainer
      style={styles.safeArea}
      edges={[
        "top",
        "left",
        "right",
      ]}
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>
            Products
          </Text>

          <Text style={styles.subtitle}>
            {pageData?.total ?? 0} products
          </Text>
        </View>

        <Pressable
          onPress={() =>
            router.push("/product/new")
          }
          style={styles.addButton}
        >
          <MaterialCommunityIcons
            name="plus"
            size={22}
            color="#FFFFFF"
          />

          <Text style={styles.addButtonText}>
            Add
          </Text>
        </Pressable>
      </View>

      <View style={styles.searchContainer}>
        <MaterialCommunityIcons
          name="magnify"
          size={22}
          color={colors.textMuted}
        />

        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search name or product code"
          placeholderTextColor={
            colors.textMuted
          }
          autoCapitalize="none"
          autoCorrect={false}
          style={styles.searchInput}
        />

        {search ? (
          <Pressable
            onPress={() => setSearch("")}
          >
            <MaterialCommunityIcons
              name="close-circle"
              size={21}
              color={colors.textMuted}
            />
          </Pressable>
        ) : null}
      </View>

      {productsQuery.isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator
            size="large"
            color={colors.primary}
          />

          <Text style={styles.loadingText}>
            Loading products…
          </Text>
        </View>
      ) : productsQuery.isError ? (
        <View style={styles.center}>
          <MaterialCommunityIcons
            name="alert-circle-outline"
            size={42}
            color={colors.danger}
          />

          <Text style={styles.errorTitle}>
            Products could not be loaded
          </Text>

          <Pressable
            onPress={() =>
              void productsQuery.refetch()
            }
            style={styles.retryButton}
          >
            <Text style={styles.retryText}>
              Try again
            </Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={pageData?.items ?? []}
          keyExtractor={(product) =>
            String(product.id)
          }
          contentContainerStyle={
            styles.listContent
          }
          ItemSeparatorComponent={() => (
            <View style={styles.separator} />
          )}
          refreshControl={
            <RefreshControl
              refreshing={
                productsQuery.isRefetching
              }
              onRefresh={() =>
                void productsQuery.refetch()
              }
              colors={[colors.primary]}
            />
          }
          renderItem={({ item }) => (
            <AdminProductCard
              product={item}
              isUpdating={
                updatingProductId === item.id
              }
              onEdit={() =>
                router.push({
                  pathname: "/product/[id]",
                  params: {
                    id: String(item.id),
                  },
                })
              }
              onToggleFeatured={() =>
                featureMutation.mutate({
                  product: item,
                })
              }
            />
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <MaterialCommunityIcons
                name="package-variant"
                size={44}
                color={colors.textMuted}
              />

              <Text style={styles.emptyTitle}>
                No products found
              </Text>

              <Text style={styles.emptyText}>
                Try another search or add a
                product.
              </Text>
            </View>
          }
          ListFooterComponent={
            pageData &&
            pageData.total_pages > 1 ? (
              <View style={styles.pagination}>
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
                      styles.pageButtonDisabled,
                  ]}
                >
                  <MaterialCommunityIcons
                    name="chevron-left"
                    size={21}
                    color={colors.primary}
                  />

                  <Text style={styles.pageText}>
                    Previous
                  </Text>
                </Pressable>

                <Text style={styles.pageStatus}>
                  {pageData.page} /{" "}
                  {pageData.total_pages}
                </Text>

                <Pressable
                  disabled={
                    page >=
                    pageData.total_pages
                  }
                  onPress={() =>
                    setPage((current) =>
                      current + 1,
                    )
                  }
                  style={[
                    styles.pageButton,
                    page >=
                      pageData.total_pages &&
                      styles.pageButtonDisabled,
                  ]}
                >
                  <Text style={styles.pageText}>
                    Next
                  </Text>

                  <MaterialCommunityIcons
                    name="chevron-right"
                    size={21}
                    color={colors.primary}
                  />
                </Pressable>
              </View>
            ) : undefined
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
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 12,
  },
  title: {
    color: colors.text,
    fontSize: 27,
    fontWeight: "800",
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 13,
    marginTop: 2,
  },
  addButton: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 15,
    borderRadius: 13,
    backgroundColor: colors.primary,
  },
  addButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },
  searchContainer: {
    minHeight: 50,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginHorizontal: 18,
    marginBottom: 12,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 15,
    backgroundColor: colors.surface,
  },
  searchInput: {
    flex: 1,
    color: colors.text,
    fontSize: 15,
  },
  listContent: {
    paddingHorizontal: 18,
    paddingBottom: 24,
  },
  separator: {
    height: 11,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  loadingText: {
    color: colors.textMuted,
    marginTop: 12,
  },
  errorTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "800",
    marginTop: 12,
  },
  retryButton: {
    marginTop: 16,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 12,
    backgroundColor: colors.primary,
  },
  retryText: {
    color: "#FFFFFF",
    fontWeight: "800",
  },
  empty: {
    alignItems: "center",
    paddingVertical: 70,
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "800",
    marginTop: 12,
  },
  emptyText: {
    color: colors.textMuted,
    textAlign: "center",
    marginTop: 5,
  },
  pagination: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 20,
  },
  pageButton: {
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 12,
    backgroundColor: colors.surface,
  },
  pageButtonDisabled: {
    opacity: 0.35,
  },
  pageText: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: "800",
  },
  pageStatus: {
    color: colors.textMuted,
    fontSize: 13,
    fontWeight: "700",
  },
});
