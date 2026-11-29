import {
  MaterialCommunityIcons,
} from "@expo/vector-icons";
import {
  useQuery,
} from "@tanstack/react-query";
import UnreadBadge from "@/components/UnreadBadge";
import { getAdminChatConversations } from "@/services/chat-service";
import {
  router,
  type Href,
} from "expo-router";
import { Image } from "expo-image";
import {
  Alert,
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
import {
  resolveMediaUrl,
} from "@/lib/api";
import { useAuth } from "@/providers/AuthProvider";
import {
  getAdminDashboard,
} from "@/services/dashboard-service";
import {
  getAdminProducts,
} from "@/services/product-service";

type IconName =
  React.ComponentProps<
    typeof MaterialCommunityIcons
  >["name"];

interface DashboardAction {
  title: string;
  icon: IconName;
  href: string | null;
}

const actions: DashboardAction[] = [
  {
    title: "Orders",
    icon: "receipt-text-outline",
    href: "/orders",
  },
  {
    title: "Messages",
    icon: "message-text-outline",
    href: "/messages",
  },
  {
    title: "Customers",
    icon: "account-group-outline",
    href: "/customers",
  },
  {
    title: "Reviews",
    icon: "star-outline",
    href: "/reviews",
  },
  {
    title: "Homepage",
    icon: "home-edit-outline",
    href: "/homepage",
  },
  {
    title: "Order Payments",
    icon: "credit-card-outline",
    href: "/orders",
  },
  {
    title: "Administrators",
    icon: "shield-account-outline",
    href: "/administrators",
  },
  {
    title: "Account",
    icon: "account-cog-outline",
    href: "/account",
  },
];

function formatMoney(value: number) {
  return `BDT ${Number(
    value,
  ).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function HomeScreen() {
  const { token, user } = useAuth();
  const messagesQuery = useQuery({
    queryKey: ["admin-chat-conversations", user?.id],
    queryFn: () => getAdminChatConversations(token!),
    enabled: Boolean(token && user && !user.must_change_password),
    refetchInterval: 10_000,
  });

  const unreadMessages = (messagesQuery.data ?? []).reduce(
    (total, conversation) => total + conversation.unread_count,
    0,
  );
  const dashboardQuery = useQuery({
    queryKey: ["admin-dashboard"],
    queryFn: () =>
      getAdminDashboard(token!),
    enabled: Boolean(token),
  });

  const productsQuery = useQuery({
    queryKey: [
      "admin-products",
      "dashboard",
    ],
    queryFn: () =>
      getAdminProducts({
        token: token!,
        page: 1,
      }),
    enabled: Boolean(token),
  });

  const dashboard =
    dashboardQuery.data;

  const products =
    productsQuery.data?.items.slice(
      0,
      10,
    ) ?? [];

  const isRefreshing =
    dashboardQuery.isRefetching ||
    productsQuery.isRefetching;

  function refreshDashboard() {
    void dashboardQuery.refetch();
    void productsQuery.refetch();
  }

  function openAction(
    action: DashboardAction,
  ) {
    if (action.href) {
      router.push(
        action.href as Href,
      );
      return;
    }

    Alert.alert(
      action.title,
      `${action.title} will be connected in the next development stage.`,
    );
  }

  return (
    <SafeAreaContainer
      style={styles.safeArea}
      edges={[
        "top",
        "left",
        "right",
      ]}
    >
      <ScrollView
        contentContainerStyle={
          styles.content
        }
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={
              refreshDashboard
            }
            colors={[colors.primary]}
          />
        }
      >
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text
              style={styles.greeting}
            >
              Welcome,{" "}
              {user?.name ?? "Admin"}
            </Text>

            <Text
              style={styles.subtitle}
            >
              Bandhon Noors
              administration
            </Text>
          </View>

          <View
            style={styles.adminIcon}
          >
            <MaterialCommunityIcons
              name="shield-crown-outline"
              size={26}
              color={colors.primary}
            />
          </View>
        </View>

        {dashboardQuery.isError ? (
          <View
            style={styles.errorBox}
          >
            <MaterialCommunityIcons
              name="alert-circle-outline"
              size={20}
              color={colors.danger}
            />

            <Text
              style={styles.errorText}
            >
              Dashboard statistics
              could not be loaded.
            </Text>

            <Pressable
              onPress={() =>
                void dashboardQuery.refetch()
              }
            >
              <Text
                style={
                  styles.retryText
                }
              >
                Retry
              </Text>
            </Pressable>
          </View>
        ) : null}

        <View style={styles.salesCard}>
          <View>
            <Text
              style={styles.salesLabel}
            >
              TOTAL SALES
            </Text>

            <Text
              style={styles.salesValue}
            >
              {dashboardQuery.isLoading
                ? "Loading..."
                : formatMoney(
                    dashboard
                      ?.total_sales ?? 0,
                  )}
            </Text>
          </View>

          <View
            style={styles.salesIcon}
          >
            <MaterialCommunityIcons
              name="finance"
              size={29}
              color="#FFFFFF"
            />
          </View>
        </View>

        <View style={styles.statGrid}>
          <View style={styles.statCard}>
            <View
              style={[
                styles.statIcon,
                styles.orderIcon,
              ]}
            >
              <MaterialCommunityIcons
                name="receipt-text-outline"
                size={22}
                color={colors.primary}
              />
            </View>

            <Text
              style={styles.statValue}
            >
              {dashboardQuery.isLoading
                ? "—"
                : dashboard
                    ?.total_orders ??
                  0}
            </Text>

            <Text
              style={styles.statLabel}
            >
              Total orders
            </Text>
          </View>

          <View style={styles.statCard}>
            <View
              style={[
                styles.statIcon,
                styles.pendingIcon,
              ]}
            >
              <MaterialCommunityIcons
                name="clock-alert-outline"
                size={22}
                color={colors.warning}
              />
            </View>

            <Text
              style={styles.statValue}
            >
              {dashboardQuery.isLoading
                ? "—"
                : dashboard
                    ?.pending_orders ??
                  0}
            </Text>

            <Text
              style={styles.statLabel}
            >
              Pending orders
            </Text>
          </View>

          <View style={styles.statCard}>
            <View
              style={[
                styles.statIcon,
                styles.productIcon,
              ]}
            >
              <MaterialCommunityIcons
                name="shopping-outline"
                size={22}
                color={colors.success}
              />
            </View>

            <Text
              style={styles.statValue}
            >
              {dashboardQuery.isLoading
                ? "—"
                : dashboard
                    ?.total_products ??
                  0}
            </Text>

            <Text
              style={styles.statLabel}
            >
              Products
            </Text>
          </View>

          <View style={styles.statCard}>
            <View
              style={[
                styles.statIcon,
                styles.customerIcon,
              ]}
            >
              <MaterialCommunityIcons
                name="account-group-outline"
                size={22}
                color="#0369A1"
              />
            </View>

            <Text
              style={styles.statValue}
            >
              {dashboardQuery.isLoading
                ? "—"
                : dashboard
                    ?.total_customers ??
                  0}
            </Text>

            <Text
              style={styles.statLabel}
            >
              Customers
            </Text>
          </View>
        </View>

        <Pressable
          onPress={() =>
            router.push(
              "/(tabs)/stock" as Href,
            )
          }
          style={styles.lowStockCard}
        >
          <View
            style={styles.lowStockIcon}
          >
            <MaterialCommunityIcons
              name="package-variant-closed"
              size={23}
              color={colors.danger}
            />
          </View>

          <View style={{ flex: 1 }}>
            <Text
              style={
                styles.lowStockTitle
              }
            >
              Low-stock variants
            </Text>

            <Text
              style={
                styles.lowStockSubtitle
              }
            >
              Open Stock to review
              warning levels
            </Text>
          </View>

          <Text
            style={
              styles.lowStockCount
            }
          >
            {dashboardQuery.isLoading
              ? "—"
              : dashboard
                  ?.low_stock_count ??
                0}
          </Text>

          <MaterialCommunityIcons
            name="chevron-right"
            size={22}
            color={colors.danger}
          />
        </Pressable>

        <Text
          style={styles.sectionTitle}
        >
          
        Management
        </Text>
              
        <View style={styles.actionGrid}>
          {actions
            .filter(
              (action) =>
                action.href !== "/administrators" || user?.role === "SUPER_ADMIN",
            )
            .map((action) => (
            <Pressable
              key={action.title}
              onPress={() =>
                openAction(action)
              }
              style={({ pressed }) => [
                styles.actionCard,
                pressed &&
                  styles.actionCardPressed,
              ]}
            >
              <View
                style={
                  styles.actionIcon
                }
              >
                <MaterialCommunityIcons
                  name={action.icon}
                  size={26}
                  color={
                    colors.primary
                  }
                />
              </View>

              <Text
                style={
                  styles.actionTitle
                }
              >
                {action.title}
              </Text>
              {action.href === "/messages" ? (
                <UnreadBadge count={unreadMessages} />
              ) : null}

              <MaterialCommunityIcons
                name="chevron-right"
                size={18}
                color={
                  colors.textMuted
                }
              />
            </Pressable>
          ))}
        </View>

        <View
          style={styles.sectionHeader}
        >
          <View>
            <Text
              style={
                styles.sectionTitleInline
              }
            >
              Current Products
            </Text>

            <Text
              style={
                styles.sectionSubtitle
              }
            >
              Latest catalog entries
            </Text>
          </View>

          <Pressable
            onPress={() =>
              router.push(
                "/(tabs)/products" as Href,
              )
            }
          >
            <Text
              style={styles.viewAll}
            >
              View all
            </Text>
          </Pressable>
        </View>

        {productsQuery.isError ? (
          <View
            style={
              styles.productError
            }
          >
            <Text
              style={
                styles.productErrorText
              }
            >
              Products could not be
              loaded.
            </Text>

            <Pressable
              onPress={() =>
                void productsQuery.refetch()
              }
            >
              <Text
                style={
                  styles.viewAll
                }
              >
                Retry
              </Text>
            </Pressable>
          </View>
        ) : products.length === 0 ? (
          <View style={styles.emptyCard}>
            <MaterialCommunityIcons
              name="shopping-outline"
              size={32}
              color={colors.primary}
            />

            <Text
              style={styles.emptyText}
            >
              {productsQuery.isLoading
                ? "Loading products..."
                : "No products found."}
            </Text>
          </View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={
              false
            }
            contentContainerStyle={
              styles.productRow
            }
          >
            {products.map((product) => {
              const imageUrl =
                resolveMediaUrl(
                  product.thumbnail_url,
                );

              return (
                <View
                  key={product.id}
                  style={
                    styles.productCard
                  }
                >
                  <View
                    style={
                      styles.productImageBox
                    }
                  >
                    {imageUrl ? (
                      <Image
                        source={imageUrl}
                        style={
                          styles.productImage
                        }
                        contentFit="cover"
                      />
                    ) : (
                      <MaterialCommunityIcons
                        name="image-off-outline"
                        size={28}
                        color={
                          colors.textMuted
                        }
                      />
                    )}

                    {product.is_featured ? (
                      <View
                        style={
                          styles.featuredBadge
                        }
                      >
                        <MaterialCommunityIcons
                          name="star"
                          size={11}
                          color="#FFFFFF"
                        />
                      </View>
                    ) : null}
                  </View>

                  <Text
                    style={
                      styles.productName
                    }
                    numberOfLines={2}
                  >
                    {product.name}
                  </Text>

                  <Text
                    style={
                      styles.productCode
                    }
                    numberOfLines={1}
                  >
                    {
                      product.product_code
                    }
                  </Text>

                  <Text
                    style={
                      styles.categoryName
                    }
                    numberOfLines={1}
                  >
                    {product.category_name ??
                      "Uncategorized"}
                  </Text>

                  <Text
                    style={
                      styles.productPrice
                    }
                  >
                    {formatMoney(
                      product.price,
                    )}
                  </Text>
                </View>
              );
            })}
          </ScrollView>
        )}
      </ScrollView>
    </SafeAreaContainer>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: 18,
    paddingTop: 15,
    paddingBottom: 32,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 18,
  },
  greeting: {
    color: colors.text,
    fontSize: 25,
    fontWeight: "800",
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 3,
  },
  adminIcon: {
    width: 47,
    height: 47,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 15,
    backgroundColor: colors.primarySoft,
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 11,
    marginBottom: 12,
    borderRadius: 11,
    backgroundColor: "#FEE2E2",
  },
  errorText: {
    flex: 1,
    color: colors.danger,
    fontSize: 10,
  },
  retryText: {
    color: colors.danger,
    fontSize: 10,
    fontWeight: "800",
  },
  salesCard: {
    minHeight: 105,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 19,
    borderRadius: 19,
    backgroundColor: colors.primary,
  },
  salesLabel: {
    color: colors.onPrimaryMuted,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 0.8,
  },
  salesValue: {
    color: "#FFFFFF",
    fontSize: 25,
    fontWeight: "800",
    marginTop: 6,
  },
  salesIcon: {
    width: 54,
    height: 54,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 17,
    backgroundColor:
      "rgba(255,255,255,0.16)",
  },
  statGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 11,
  },
  statCard: {
    width: "48.5%",
    minHeight: 119,
    padding: 13,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    backgroundColor: colors.surface,
  },
  statIcon: {
    width: 39,
    height: 39,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
  },
  orderIcon: {
    backgroundColor: colors.primarySoft,
  },
  pendingIcon: {
    backgroundColor: "#FEF3C7",
  },
  productIcon: {
    backgroundColor: "#DCFCE7",
  },
  customerIcon: {
    backgroundColor: "#E0F2FE",
  },
  statValue: {
    color: colors.text,
    fontSize: 22,
    fontWeight: "800",
    marginTop: 9,
  },
  statLabel: {
    color: colors.textMuted,
    fontSize: 10,
    marginTop: 2,
  },
  lowStockCard: {
    minHeight: 70,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 12,
    marginTop: 11,
    borderWidth: 1,
    borderColor: "#FECACA",
    borderRadius: 16,
    backgroundColor: "#FFF1F2",
  },
  lowStockIcon: {
    width: 43,
    height: 43,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 13,
    backgroundColor: "#FEE2E2",
  },
  lowStockTitle: {
    color: colors.danger,
    fontSize: 12,
    fontWeight: "800",
  },
  lowStockSubtitle: {
    color: "#9F1239",
    fontSize: 9,
    marginTop: 2,
  },
  lowStockCount: {
    color: colors.danger,
    fontSize: 21,
    fontWeight: "800",
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "800",
    marginTop: 25,
    marginBottom: 12,
  },
  actionGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  actionCard: {
    width: "48.5%",
    minHeight: 75,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 15,
    backgroundColor: colors.surface,
  },
  actionCardPressed: {
    backgroundColor: colors.primarySoft,
  },
  actionIcon: {
    width: 41,
    height: 41,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
  },
  actionTitle: {
    flex: 1,
    color: colors.text,
    fontSize: 11,
    fontWeight: "800",
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    marginTop: 26,
    marginBottom: 12,
  },
  sectionTitleInline: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "800",
  },
  sectionSubtitle: {
    color: colors.textMuted,
    fontSize: 10,
    marginTop: 2,
  },
  viewAll: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: "800",
  },
  productRow: {
    gap: 11,
    paddingRight: 4,
  },
  productCard: {
    width: 150,
    padding: 10,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    backgroundColor: colors.surface,
  },
  productImageBox: {
    width: "100%",
    height: 142,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
  },
  productImage: {
    width: "100%",
    height: "100%",
  },
  featuredBadge: {
    position: "absolute",
    top: 7,
    right: 7,
    width: 25,
    height: 25,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 13,
    backgroundColor: colors.accent,
  },
  productName: {
    minHeight: 34,
    color: colors.text,
    fontSize: 12,
    fontWeight: "800",
    lineHeight: 17,
    marginTop: 9,
  },
  productCode: {
    color: colors.textMuted,
    fontSize: 9,
    marginTop: 2,
  },
  categoryName: {
    color: colors.primary,
    fontSize: 9,
    fontWeight: "700",
    marginTop: 5,
  },
  productPrice: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "800",
    marginTop: 5,
  },
  productError: {
    flexDirection: "row",
    justifyContent: "space-between",
    padding: 15,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 15,
    backgroundColor: colors.surface,
  },
  productErrorText: {
    color: colors.textMuted,
    fontSize: 11,
  },
  emptyCard: {
    minHeight: 125,
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 17,
    backgroundColor: colors.surface,
  },
  emptyText: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 9,
  },
});
