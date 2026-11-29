import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { router } from "expo-router";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView as SafeAreaContainer } from "react-native-safe-area-context";

import { colors } from "@/constants/theme";
import { useAuth } from "@/providers/AuthProvider";
import {
  getAdminOrders,
  updateAdminOrderStatus,
  verifyAdminManualPayment,
} from "@/services/order-service";
import { AdminOrder, OrderStatus } from "@/types/order";
import AdminShipmentEditor from "@/components/order/AdminShipmentEditor";

const statusOptions: (
  OrderStatus | ""
)[] = [
  "",
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "CANCELLED",
];

const nextStatuses: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["SHIPPED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};

const actionLabels: Partial<Record<OrderStatus, string>> = {
  CONFIRMED: "Confirm",
  PROCESSING: "Process",
  SHIPPED: "Ship",
  DELIVERED: "Deliver",
  CANCELLED: "Cancel",
};

function formatMoney(value: number) {
  return `BDT ${Number(value).toFixed(2)}`;
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString();
}

function getStatusColors(status: OrderStatus) {
  switch (status) {
    case "PENDING":
      return {
        background: "#FEF3C7",
        text: "#92400E",
      };

    case "CONFIRMED":
      return {
        background: "#DBEAFE",
        text: "#1D4ED8",
      };

    case "PROCESSING":
      return {
        background: colors.primarySoft,
        text: colors.primaryDark,
      };

    case "SHIPPED":
      return {
        background: "#E0E7FF",
        text: "#4338CA",
      };

    case "DELIVERED":
      return {
        background: "#DCFCE7",
        text: colors.success,
      };

    case "CANCELLED":
      return {
        background: "#FEE2E2",
        text: colors.danger,
      };
  }
}

export default function OrdersScreen() {
  const { token } = useAuth();
  const queryClient = useQueryClient();

  const [page, setPage] = useState(1);

  const [search, setSearch] = useState("");

  const [statusFilter, setStatusFilter] = useState<OrderStatus | "">("");

  const [expandedOrderId, setExpandedOrderId] = useState<number | null>(null);

  const [workingOrderId, setWorkingOrderId] = useState<number | null>(null);

  const [error, setError] = useState<string | null>(null);

  const ordersQuery = useQuery({
    queryKey: ["admin-orders", page, search.trim(), statusFilter],
    queryFn: () =>
      getAdminOrders(token!, {
        page,
        query: search,
        status: statusFilter,
      }),
    enabled: Boolean(token),
  });

  const orders = useMemo(
  () =>
    ordersQuery.data?.items ?? [],
  [ordersQuery.data?.items],
);

  const summary = useMemo(() => {
    return {
      total: ordersQuery.data?.total ?? 0,
      pending: orders.filter((order) => order.status === "PENDING").length,
    };
  }, [
  orders,
  ordersQuery.data?.total,
]);

  function selectStatus(status: OrderStatus | "") {
    setStatusFilter(status);
    setPage(1);
  }

  async function changeStatus(order: AdminOrder, newStatus: OrderStatus) {
    if (!token) {
      return;
    }

    try {
      setWorkingOrderId(order.id);
      setError(null);

      await updateAdminOrderStatus(token, order.id, newStatus);

      await queryClient.invalidateQueries({
        queryKey: ["admin-orders"],
      });
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to update order.",
      );
    } finally {
      setWorkingOrderId(null);
    }
  }

  function requestStatusChange(order: AdminOrder, newStatus: OrderStatus) {
    if (newStatus !== "CANCELLED") {
      void changeStatus(order, newStatus);
      return;
    }

    Alert.alert(
      "Cancel order",
      `Cancel order #${order.id}? Its reserved stock will be returned.`,
      [
        {
          text: "Keep Order",
          style: "cancel",
        },
        {
          text: "Cancel Order",
          style: "destructive",
          onPress: () => {
            void changeStatus(order, newStatus);
          },
        },
      ],
    );
  }

  async function reviewPayment(
    order: AdminOrder,
    decision: "APPROVE" | "REJECT",
  ) {
    if (!token) {
      return;
    }

    const payment = order.payment;

    if (!payment) {
      return;
    }

    const action = decision === "APPROVE" ? "approve" : "reject";

    Alert.alert(
      `${action[0].toUpperCase()}${action.slice(1)} payment`,
      `${action[0].toUpperCase()}${action.slice(
        1,
      )} the ${payment.payment_method} payment for order #${order.id}?`,
      [
        {
          text: "Back",
          style: "cancel",
        },
        {
          text: decision === "APPROVE" ? "Approve" : "Reject",
          style: decision === "REJECT" ? "destructive" : "default",
          onPress: async () => {
            try {
              setWorkingOrderId(order.id);
              setError(null);

              await verifyAdminManualPayment(token, order.id, {
                decision,
              });

              await queryClient.invalidateQueries({
                queryKey: ["admin-orders"],
              });
            } catch (requestError) {
              setError(
                requestError instanceof Error
                  ? requestError.message
                  : "Unable to review payment.",
              );
            } finally {
              setWorkingOrderId(null);
            }
          },
        },
      ],
    );
  }

  function renderOrder({ item }: { item: AdminOrder }) {
    const expanded = expandedOrderId === item.id;

    const statusColors = getStatusColors(item.status);

    const availableStatuses = nextStatuses[item.status];

    const working = workingOrderId === item.id;

    const manualPaymentPending =
      item.payment !== null &&
      ["BKASH", "NAGAD"].includes(item.payment.payment_method) &&
      item.payment.payment_status === "PENDING";

    return (
      <View style={styles.orderCard}>
        <Pressable
          onPress={() => setExpandedOrderId(expanded ? null : item.id)}
          style={styles.orderHeader}
        >
          <View style={{ flex: 1 }}>
            <View style={styles.orderNumberRow}>
              <Text style={styles.orderNumber}>Order #{item.id}</Text>

              <View
                style={[
                  styles.statusBadge,
                  {
                    backgroundColor: statusColors.background,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.statusText,
                    {
                      color: statusColors.text,
                    },
                  ]}
                >
                  {item.status}
                </Text>
              </View>
            </View>

            <Text style={styles.customerName} numberOfLines={1}>
              {item.customer_name}
            </Text>

            <Text style={styles.customerEmail} numberOfLines={1}>
              {item.customer_email}
            </Text>
          </View>

          <MaterialCommunityIcons
            name={expanded ? "chevron-up" : "chevron-down"}
            size={24}
            color={colors.textMuted}
          />
        </Pressable>

        <View style={styles.orderSummary}>
          <View>
            <Text style={styles.metaLabel}>TOTAL</Text>

            <Text style={styles.totalAmount}>
              {formatMoney(item.total_amount)}
            </Text>
          </View>

          <View>
            <Text style={styles.metaLabel}>ITEMS</Text>

            <Text style={styles.metaValue}>
              {item.items.reduce(
                (total, orderItem) => total + orderItem.quantity,
                0,
              )}
            </Text>
          </View>

          <View>
            <Text style={styles.metaLabel}>DATE</Text>

            <Text style={styles.dateValue}>
              {new Date(item.created_at).toLocaleDateString()}
            </Text>
          </View>
        </View>

        {expanded ? (
          <View style={styles.details}>
            <View style={styles.detailSection}>
              <Text style={styles.detailTitle}>Products</Text>

              {item.items.map((orderItem) => (
                <View key={orderItem.id} style={styles.itemRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.itemName}>
                      {orderItem.product_name}
                    </Text>

                    <Text style={styles.itemVariant}>
                      {orderItem.variant_info}
                    </Text>
                  </View>

                  <Text style={styles.itemQuantity}>×{orderItem.quantity}</Text>

                  <Text style={styles.itemPrice}>
                    {formatMoney(orderItem.unit_price * orderItem.quantity)}
                  </Text>
                </View>
              ))}
            </View>

            <View style={styles.amountSection}>
              <View style={styles.amountRow}>
                <Text style={styles.amountLabel}>Subtotal</Text>

                <Text style={styles.amountValue}>
                  {formatMoney(item.subtotal)}
                </Text>
              </View>

              <View style={styles.amountRow}>
                <Text style={styles.amountLabel}>Delivery</Text>

                <Text style={styles.amountValue}>
                  {formatMoney(item.delivery_charge)}
                </Text>
              </View>
            </View>

            <View style={styles.detailSection}>
              <Text style={styles.detailTitle}>Shipping</Text>

              <Text style={styles.detailText}>{item.shipping_address}</Text>

              <Text style={styles.detailMuted}>Area: {item.delivery_area}</Text>

              {item.courier_name ? (
                <Text style={styles.detailMuted}>
                  Courier: {item.courier_name}
                </Text>
              ) : null}

              {item.tracking_number ? (
                <Text style={styles.detailMuted}>
                  Tracking: {item.tracking_number}
                </Text>
              ) : null}
            </View>

            {item.payment ? (
              <View style={styles.detailSection}>
                <Text style={styles.detailTitle}>Payment</Text>

                <View style={styles.paymentRow}>
                  <Text style={styles.detailText}>
                    {item.payment.payment_method}
                  </Text>

                  <Text style={styles.paymentStatus}>
                    {item.payment.payment_status}
                  </Text>
                </View>

                {item.payment.sender_number ? (
                  <Text style={styles.detailMuted}>
                    Sender: {item.payment.sender_number}
                  </Text>
                ) : null}

                {item.payment.transaction_id ? (
                  <Text style={styles.detailMuted}>
                    Transaction: {item.payment.transaction_id}
                  </Text>
                ) : null}

                {manualPaymentPending ? (
                  <View style={styles.paymentActions}>
                    <Pressable
                      disabled={working}
                      onPress={() => void reviewPayment(item, "APPROVE")}
                      style={[styles.paymentButton, styles.approveButton]}
                    >
                      <Text style={styles.paymentButtonText}>Approve</Text>
                    </Pressable>

                    <Pressable
                      disabled={working}
                      onPress={() => void reviewPayment(item, "REJECT")}
                      style={[styles.paymentButton, styles.rejectButton]}
                    >
                      <Text style={styles.rejectText}>Reject</Text>
                    </Pressable>
                  </View>
                ) : null}
              </View>
            ) : null}

            <Text style={styles.createdAt}>
              Created {formatDate(item.created_at)}
            </Text>

            {token ? (
              <AdminShipmentEditor
                token={token}
                order={item}
                onUpdated={(updated) => {
                  queryClient.setQueriesData(
                    {
                      queryKey: ["admin-orders"],
                    },
                    (
                      current:
                        | {
                            items: AdminOrder[];
                            total: number;
                            page: number;
                            page_size: number;
                            total_pages: number;
                          }
                        | undefined,
                    ) => {
                      if (!current) {
                        return current;
                      }

                      return {
                        ...current,
                        items: current.items.map((currentOrder) =>
                          currentOrder.id === updated.id
                            ? {
                                ...currentOrder,
                                ...updated,
                              }
                            : currentOrder,
                        ),
                      };
                    },
                  );
                }}
              />
            ) : null}

            {availableStatuses.length > 0 ? (
              <View style={styles.statusActions}>
                {availableStatuses.map((newStatus) => (
                  <Pressable
                    key={newStatus}
                    disabled={working}
                    onPress={() => requestStatusChange(item, newStatus)}
                    style={[
                      styles.statusButton,
                      newStatus === "CANCELLED"
                        ? styles.cancelButton
                        : styles.primaryButton,
                      working && styles.disabledButton,
                    ]}
                  >
                    {working ? (
                      <ActivityIndicator
                        size="small"
                        color={
                          newStatus === "CANCELLED" ? colors.danger : "#FFFFFF"
                        }
                      />
                    ) : (
                      <Text
                        style={
                          newStatus === "CANCELLED"
                            ? styles.cancelButtonText
                            : styles.primaryButtonText
                        }
                      >
                        {actionLabels[newStatus]}
                      </Text>
                    )}
                  </Pressable>
                ))}
              </View>
            ) : null}
          </View>
        ) : null}
      </View>
    );
  }

  return (
    <SafeAreaContainer
      style={styles.safeArea}
      edges={["top", "bottom", "left", "right"]}
    >
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} style={styles.backButton}>
          <MaterialCommunityIcons
            name="arrow-left"
            size={24}
            color={colors.text}
          />
        </Pressable>

        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Orders</Text>

          <Text style={styles.subtitle}>Manage customer orders</Text>
        </View>

        <View style={styles.headerCount}>
          <Text style={styles.headerCountText}>{summary.total}</Text>
        </View>
      </View>

      <View style={styles.summaryRow}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryValue}>{summary.total}</Text>

          <Text style={styles.summaryLabel}>Total orders</Text>
        </View>

        <View style={[styles.summaryCard, styles.pendingSummary]}>
          <Text style={[styles.summaryValue, styles.pendingValue]}>
            {summary.pending}
          </Text>

          <Text style={[styles.summaryLabel, styles.pendingLabel]}>
            Pending on page
          </Text>
        </View>
      </View>

      <View style={styles.searchContainer}>
        <MaterialCommunityIcons
          name="magnify"
          size={21}
          color={colors.textMuted}
        />

        <TextInput
          value={search}
          onChangeText={(value) => {
            setSearch(value);
            setPage(1);
          }}
          placeholder="Order, customer or email"
          placeholderTextColor={colors.textMuted}
          autoCapitalize="none"
          style={styles.searchInput}
        />

        {search ? (
          <Pressable
            onPress={() => {
              setSearch("");
              setPage(1);
            }}
          >
            <MaterialCommunityIcons
              name="close-circle"
              size={20}
              color={colors.textMuted}
            />
          </Pressable>
        ) : null}
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {statusOptions.map((status) => {
          const active = statusFilter === status;

          return (
            <Pressable
              key={status || "ALL"}
              onPress={() => selectStatus(status)}
              style={[styles.filterButton, active && styles.activeFilter]}
            >
              <Text
                style={[styles.filterText, active && styles.activeFilterText]}
              >
                {status || "ALL"}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {error ? (
        <View style={styles.errorBox}>
          <Text style={styles.errorText}>{error}</Text>

          <Pressable onPress={() => setError(null)}>
            <MaterialCommunityIcons
              name="close"
              size={19}
              color={colors.danger}
            />
          </Pressable>
        </View>
      ) : null}

      {ordersQuery.isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : ordersQuery.isError ? (
        <View style={styles.center}>
          <MaterialCommunityIcons
            name="alert-circle-outline"
            size={45}
            color={colors.danger}
          />

          <Text style={styles.errorTitle}>Orders could not be loaded</Text>

          <Pressable
            onPress={() => void ordersQuery.refetch()}
            style={styles.retryButton}
          >
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </View>
      ) : (
        <FlatList
          data={orders}
          keyExtractor={(item) => String(item.id)}
          renderItem={renderOrder}
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={() => <View style={styles.separator} />}
          refreshControl={
            <RefreshControl
              refreshing={ordersQuery.isRefetching}
              onRefresh={() => void ordersQuery.refetch()}
              colors={[colors.primary]}
            />
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <MaterialCommunityIcons
                name="receipt-text-outline"
                size={45}
                color={colors.textMuted}
              />

              <Text style={styles.emptyTitle}>No orders found</Text>
            </View>
          }
          ListFooterComponent={
            <View style={styles.pagination}>
              <Pressable
                disabled={page <= 1}
                onPress={() => setPage((current) => Math.max(1, current - 1))}
                style={[styles.pageButton, page <= 1 && styles.disabledButton]}
              >
                <MaterialCommunityIcons
                  name="chevron-left"
                  size={20}
                  color={colors.primary}
                />

                <Text style={styles.pageButtonText}>Previous</Text>
              </Pressable>

              <Text style={styles.pageText}>
                {page} / {ordersQuery.data?.total_pages ?? 1}
              </Text>

              <Pressable
                disabled={page >= (ordersQuery.data?.total_pages ?? 1)}
                onPress={() =>
                  setPage((current) =>
                    Math.min(
                      ordersQuery.data?.total_pages ?? current,
                      current + 1,
                    ),
                  )
                }
                style={[
                  styles.pageButton,
                  page >= (ordersQuery.data?.total_pages ?? 1) &&
                    styles.disabledButton,
                ]}
              >
                <Text style={styles.pageButtonText}>Next</Text>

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
    minHeight: 70,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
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
    fontSize: 11,
    marginTop: 1,
  },
  headerCount: {
    minWidth: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
    borderRadius: 13,
    backgroundColor: colors.primary,
  },
  headerCountText: {
    color: "#FFFFFF",
    fontWeight: "800",
  },
  summaryRow: {
    flexDirection: "row",
    gap: 10,
    paddingHorizontal: 18,
    marginBottom: 11,
  },
  summaryCard: {
    flex: 1,
    padding: 14,
    borderRadius: 15,
    backgroundColor: colors.primary,
  },
  pendingSummary: {
    backgroundColor: "#FEF3C7",
  },
  summaryValue: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "800",
  },
  pendingValue: {
    color: "#92400E",
  },
  summaryLabel: {
    color: colors.onPrimaryMuted,
    fontSize: 10,
    marginTop: 3,
  },
  pendingLabel: {
    color: "#92400E",
  },
  searchContainer: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 18,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    backgroundColor: colors.surface,
  },
  searchInput: {
    flex: 1,
    color: colors.text,
    fontSize: 14,
  },
  filterRow: {
    gap: 7,
    paddingHorizontal: 18,
    paddingVertical: 11,
  },
  filterButton: {
    minHeight: 34,
    justifyContent: "center",
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    backgroundColor: colors.surface,
  },
  activeFilter: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  filterText: {
    color: colors.textMuted,
    fontSize: 9,
    fontWeight: "800",
  },
  activeFilterText: {
    color: "#FFFFFF",
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginHorizontal: 18,
    marginBottom: 10,
    padding: 11,
    borderRadius: 11,
    backgroundColor: "#FEE2E2",
  },
  errorText: {
    flex: 1,
    color: colors.danger,
    fontSize: 11,
  },
  listContent: {
    paddingHorizontal: 18,
    paddingBottom: 28,
  },
  separator: {
    height: 11,
  },
  orderCard: {
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 17,
    backgroundColor: colors.surface,
  },
  orderHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    padding: 14,
  },
  orderNumberRow: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: 7,
  },
  orderNumber: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "800",
  },
  statusBadge: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 7,
  },
  statusText: {
    fontSize: 8,
    fontWeight: "900",
  },
  customerName: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "700",
    marginTop: 7,
  },
  customerEmail: {
    color: colors.textMuted,
    fontSize: 10,
    marginTop: 1,
  },
  orderSummary: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingVertical: 11,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.background,
  },
  metaLabel: {
    color: colors.textMuted,
    fontSize: 8,
    fontWeight: "800",
  },
  totalAmount: {
    color: colors.primary,
    fontSize: 13,
    fontWeight: "800",
    marginTop: 2,
  },
  metaValue: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "800",
    marginTop: 2,
  },
  dateValue: {
    color: colors.text,
    fontSize: 10,
    fontWeight: "700",
    marginTop: 3,
  },
  details: {
    padding: 14,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  detailSection: {
    padding: 12,
    marginBottom: 10,
    borderRadius: 12,
    backgroundColor: colors.background,
  },
  detailTitle: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "800",
    marginBottom: 9,
  },
  detailText: {
    color: colors.text,
    fontSize: 11,
    lineHeight: 17,
  },
  detailMuted: {
    color: colors.textMuted,
    fontSize: 10,
    lineHeight: 16,
    marginTop: 3,
  },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingVertical: 7,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  itemName: {
    color: colors.text,
    fontSize: 11,
    fontWeight: "700",
  },
  itemVariant: {
    color: colors.textMuted,
    fontSize: 9,
    marginTop: 2,
  },
  itemQuantity: {
    color: colors.text,
    fontSize: 11,
    fontWeight: "800",
  },
  itemPrice: {
    minWidth: 72,
    color: colors.primary,
    fontSize: 10,
    fontWeight: "800",
    textAlign: "right",
  },
  amountSection: {
    gap: 7,
    paddingHorizontal: 4,
    marginBottom: 12,
  },
  amountRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  amountLabel: {
    color: colors.textMuted,
    fontSize: 10,
  },
  amountValue: {
    color: colors.text,
    fontSize: 10,
    fontWeight: "800",
  },
  paymentRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 10,
  },
  paymentStatus: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: "800",
  },
  paymentActions: {
    flexDirection: "row",
    gap: 8,
    marginTop: 11,
  },
  paymentButton: {
    flex: 1,
    minHeight: 38,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 10,
  },
  approveButton: {
    backgroundColor: colors.success,
  },
  rejectButton: {
    borderWidth: 1,
    borderColor: colors.danger,
    backgroundColor: "#FFFFFF",
  },
  paymentButtonText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "800",
  },
  rejectText: {
    color: colors.danger,
    fontSize: 11,
    fontWeight: "800",
  },
  createdAt: {
    color: colors.textMuted,
    fontSize: 9,
    marginBottom: 11,
  },
  statusActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  statusButton: {
    minWidth: 95,
    minHeight: 40,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 14,
    borderRadius: 11,
  },
  primaryButton: {
    backgroundColor: colors.primary,
  },
  cancelButton: {
    borderWidth: 1,
    borderColor: colors.danger,
    backgroundColor: "#FFFFFF",
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "800",
  },
  cancelButtonText: {
    color: colors.danger,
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
