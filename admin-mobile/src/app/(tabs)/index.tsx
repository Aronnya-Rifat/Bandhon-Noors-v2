import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useQuery } from "@tanstack/react-query";
import UnreadBadge from "@/components/UnreadBadge";
import { getAdminChatConversations } from "@/services/chat-service";
import { router, type Href } from "expo-router";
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
import { SafeAreaView as SafeAreaContainer } from "react-native-safe-area-context";

import { colors } from "@/constants/theme";
import { resolveMediaUrl } from "@/lib/api";
import { useAuth } from "@/providers/AuthProvider";
import { getAdminDashboard } from "@/services/dashboard-service";
import { getAdminProducts } from "@/services/product-service";

type IconName = React.ComponentProps<typeof MaterialCommunityIcons>["name"];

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
  return `BDT ${Number(value).toLocaleString(undefined, {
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
    queryFn: () => getAdminDashboard(token!),
    enabled: Boolean(token),
  });

  const productsQuery = useQuery({
    queryKey: ["admin-products", "dashboard"],
    queryFn: () =>
      getAdminProducts({
        token: token!,
        page: 1,
      }),
    enabled: Boolean(token),
  });

  const dashboard = dashboardQuery.data;

  const products = productsQuery.data?.items.slice(0, 10) ?? [];

  const isRefreshing =
    dashboardQuery.isRefetching || productsQuery.isRefetching;

  function refreshDashboard() {
    void dashboardQuery.refetch();
    void productsQuery.refetch();
  }

  function openAction(action: DashboardAction) {
    if (action.href) {
      router.push(action.href as Href);
      return;
    }

    Alert.alert(
      action.title,
      `${action.title} will be connected in the next development stage.`,
    );
  }
  const visibleActions = actions
    .filter(
      (action) =>
        action.href !== "/administrators" || user?.role === "SUPER_ADMIN",
    )
    .sort((a, b) => {
      const priority = (href: string | null) =>
        href === "/messages" ? 0 : href === "/orders" ? 1 : 2;

      return priority(a.href) - priority(b.href);
    });

  const actionRows = visibleActions.flatMap((action, index) =>
    index % 2 === 0
      ? [[action, ...visibleActions.slice(index + 1, index + 2)]]
      : [],
  );
  return (
    <SafeAreaContainer style={styles.safeArea} edges={["top", "left", "right"]}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={refreshDashboard}
            colors={[colors.primary]}
          />
        }
      >
        <View style={styles.header}>
          <View style={{ flex: 1 }}>
            <Text style={styles.greeting}>
              Welcome, {user?.name ?? "Admin"}
            </Text>

            <Text style={styles.subtitle}>Bandhon Noors administration</Text>
          </View>

          <View style={styles.adminIcon}>
            <MaterialCommunityIcons
              name="shield-crown-outline"
              size={26}
              color={colors.primary}
            />
          </View>
        </View>

        {dashboardQuery.isError ? (
          <View style={styles.errorBox}>
            <MaterialCommunityIcons
              name="alert-circle-outline"
              size={20}
              color={colors.danger}
            />

            <Text style={styles.errorText}>
              Dashboard statistics could not be loaded.
            </Text>

            <Pressable onPress={() => void dashboardQuery.refetch()}>
              <Text style={styles.retryText}>Retry</Text>
            </Pressable>
          </View>
        ) : null}

        <View style={styles.dashboardRow}>
          <View style={[styles.summaryTile, styles.salesTile]}>
            <Text style={styles.salesLabel}>Total sales</Text>
            <Text style={styles.salesValue}>
              {dashboard ? formatMoney(dashboard.total_sales) : "—"}
            </Text>
          </View>

          <View style={styles.summaryTile}>
            <Text style={styles.summaryLabel}>Total orders</Text>
            <Text style={styles.summaryValue}>
              {dashboard?.total_orders ?? "—"}
            </Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Management</Text>

        <View style={styles.actionGrid}>
          {actionRows.map((row) => (
            <View key={row[0].title} style={styles.dashboardRow}>
              {row.map((action) => (
                <Pressable
                  key={action.title}
                  accessibilityRole="button"
                  onPress={() => openAction(action)}
                  style={({ pressed }) => [
                    styles.actionCard,
                    pressed && styles.actionCardPressed,
                  ]}
                >
                  <View style={styles.actionIconRow}>
                    <View style={styles.actionIcon}>
                      <MaterialCommunityIcons
                        name={action.icon}
                        size={22}
                        color={colors.primary}
                      />
                    </View>
                    {action.href === "/messages" ? (
                      <UnreadBadge count={unreadMessages} />
                    ) : null}
                  </View>
                  <Text style={styles.actionTitle}>{action.title}</Text>
                </Pressable>
              ))}
              {row.length === 1 ? (
                <View style={styles.emptyActionSlot} />
              ) : null}
            </View>
          ))}
        </View>

        <View style={styles.secondaryStats}>
          <Text style={styles.summaryLabel}>
            Pending orders: {dashboard?.pending_orders ?? "—"}
          </Text>
          <Text style={styles.summaryLabel}>
            Products: {dashboard?.total_products ?? "—"}
          </Text>
          <Text style={styles.summaryLabel}>
            Customers: {dashboard?.total_customers ?? "—"}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/(tabs)/stock" as Href)}
          >
            <Text style={styles.lowStockLink}>
              Low-stock variants: {dashboard?.low_stock_count ?? "—"}
            </Text>
          </Pressable>
        </View>
        <View style={styles.sectionHeader}>
          <View>
            <Text style={styles.sectionTitleInline}>Current Products</Text>

            <Text style={styles.sectionSubtitle}>Latest catalog entries</Text>
          </View>

          <Pressable onPress={() => router.push("/(tabs)/products" as Href)}>
            <Text style={styles.viewAll}>View all</Text>
          </Pressable>
        </View>

        {productsQuery.isError ? (
          <View style={styles.productError}>
            <Text style={styles.productErrorText}>
              Products could not be loaded.
            </Text>

            <Pressable onPress={() => void productsQuery.refetch()}>
              <Text style={styles.viewAll}>Retry</Text>
            </Pressable>
          </View>
        ) : products.length === 0 ? (
          <View style={styles.emptyCard}>
            <MaterialCommunityIcons
              name="shopping-outline"
              size={32}
              color={colors.primary}
            />

            <Text style={styles.emptyText}>
              {productsQuery.isLoading
                ? "Loading products..."
                : "No products found."}
            </Text>
          </View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.productRow}
          >
            {products.map((product) => {
              const imageUrl = resolveMediaUrl(product.thumbnail_url);

              return (
                <View key={product.id} style={styles.productCard}>
                  <View style={styles.productImageBox}>
                    {imageUrl ? (
                      <Image
                        source={imageUrl}
                        style={styles.productImage}
                        contentFit="cover"
                      />
                    ) : (
                      <MaterialCommunityIcons
                        name="image-off-outline"
                        size={28}
                        color={colors.textMuted}
                      />
                    )}

                    {product.is_featured ? (
                      <View style={styles.featuredBadge}>
                        <MaterialCommunityIcons
                          name="star"
                          size={11}
                          color="#FFFFFF"
                        />
                      </View>
                    ) : null}
                  </View>

                  <Text style={styles.productName} numberOfLines={2}>
                    {product.name}
                  </Text>

                  <Text style={styles.productCode} numberOfLines={1}>
                    {product.product_code}
                  </Text>

                  <Text style={styles.categoryName} numberOfLines={1}>
                    {product.category_name ?? "Uncategorized"}
                  </Text>

                  <Text style={styles.productPrice}>
                    {formatMoney(product.price)}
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
    dashboardRow: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: 8,
  },
  summaryTile: {
    flex: 1,
    minWidth: 0,
    justifyContent: "center",
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.surface,
  },
  salesTile: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  summaryLabel: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "600",
  },
  summaryValue: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "800",
    marginTop: 2,
  },
  salesLabel: {
    color: colors.onPrimaryMuted,
    fontSize: 12,
    fontWeight: "600",
  },
  salesValue: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "800",
    marginTop: 2,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "800",
    marginTop: 14,
    marginBottom: 8,
  },
  actionGrid: {
    gap: 8,
  },
  actionCard: {
    flex: 1,
    minWidth: 0,
    minHeight: 64,
    justifyContent: "center",
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.surface,
  },
  emptyActionSlot: {
    flex: 1,
    minWidth: 0,
  },
  actionCardPressed: {
    backgroundColor: colors.primarySoft,
  },
  actionIconRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  actionIcon: {
    width: 30,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    backgroundColor: colors.primarySoft,
  },
  actionTitle: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "800",
  },
  secondaryStats: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginTop: 14,
  },
  lowStockLink: {
    color: colors.danger,
    fontSize: 12,
    fontWeight: "700",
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
