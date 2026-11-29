import React from "react";
import {
  MaterialCommunityIcons,
} from "@expo/vector-icons";
import {
  useQuery,
} from "@tanstack/react-query";
import { router } from "expo-router";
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

import { colors } from "@/constants/theme";
import { useAuth } from "@/providers/AuthProvider";
import {
  getAdminCustomers,
} from "@/services/customer-service";
import {
  AdminCustomer,
} from "@/types/customer";

function formatMoney(value: number) {
  return `BDT ${Number(
    value,
  ).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatDate(value: string) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleDateString();
}

function getInitials(name: string) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0])
    .join("")
    .toUpperCase();

  return initials || "C";
}

export default function CustomersScreen() {
  const { token } = useAuth();

  const [page, setPage] =
    React.useState(1);

  const [search, setSearch] =
    React.useState("");

  const customersQuery = useQuery({
    queryKey: [
      "admin-customers",
      page,
      search.trim(),
    ],
    queryFn: () =>
      getAdminCustomers(token!, {
        page,
        query: search,
      }),
    enabled: Boolean(token),
  });

  const customers =
    customersQuery.data?.items ?? [];

  function renderCustomer({
    item,
  }: {
    item: AdminCustomer;
  }) {
    return (
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <View style={styles.avatar}>
            <Text
              style={
                styles.avatarText
              }
            >
              {getInitials(item.name)}
            </Text>
          </View>

          <View style={{ flex: 1 }}>
            <View
              style={styles.nameRow}
            >
              <Text
                style={
                  styles.customerName
                }
                numberOfLines={1}
              >
                {item.name}
              </Text>

              <View
                style={[
                  styles.statusBadge,
                  item.is_active
                    ? styles.activeBadge
                    : styles.inactiveBadge,
                ]}
              >
                <Text
                  style={[
                    styles.statusText,
                    item.is_active
                      ? styles.activeText
                      : styles.inactiveText,
                  ]}
                >
                  {item.is_active
                    ? "ACTIVE"
                    : "INACTIVE"}
                </Text>
              </View>
            </View>

            <Text
              style={
                styles.customerEmail
              }
              numberOfLines={1}
            >
              {item.email}
            </Text>

            <Text
              style={
                styles.customerPhone
              }
            >
              {item.phone ||
                "No phone number"}
            </Text>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <MaterialCommunityIcons
              name="receipt-text-outline"
              size={20}
              color={colors.primary}
            />

            <View>
              <Text
                style={styles.statValue}
              >
                {item.order_count}
              </Text>

              <Text
                style={styles.statLabel}
              >
                Orders
              </Text>
            </View>
          </View>

          <View style={styles.statBox}>
            <MaterialCommunityIcons
              name="cash-multiple"
              size={20}
              color={colors.success}
            />

            <View style={{ flex: 1 }}>
              <Text
                style={
                  styles.spentValue
                }
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {formatMoney(
                  item.total_spent,
                )}
              </Text>

              <Text
                style={styles.statLabel}
              >
                Delivered sales
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.joinedRow}>
          <MaterialCommunityIcons
            name="calendar-outline"
            size={15}
            color={colors.textMuted}
          />

          <Text
            style={styles.joinedText}
          >
            Joined{" "}
            {formatDate(
              item.created_at,
            )}
          </Text>
        </View>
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
            Customers
          </Text>

          <Text style={styles.subtitle}>
            Registered customer accounts
          </Text>
        </View>

        <View style={styles.totalBox}>
          <Text
            style={styles.totalValue}
          >
            {customersQuery.data
              ?.total ?? 0}
          </Text>

          <Text
            style={styles.totalLabel}
          >
            Total
          </Text>
        </View>
      </View>

      <View
        style={styles.searchContainer}
      >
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
          placeholder="Search name, email or phone"
          placeholderTextColor={
            colors.textMuted
          }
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

      <Text style={styles.pageSummary}>
        Page {page} of{" "}
        {customersQuery.data
          ?.total_pages ?? 1}
      </Text>

      {customersQuery.isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator
            size="large"
            color={colors.primary}
          />
        </View>
      ) : customersQuery.isError ? (
        <View style={styles.center}>
          <MaterialCommunityIcons
            name="alert-circle-outline"
            size={44}
            color={colors.danger}
          />

          <Text
            style={styles.errorTitle}
          >
            Customers could not be
            loaded
          </Text>

          <Pressable
            onPress={() =>
              void customersQuery.refetch()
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
          data={customers}
          keyExtractor={(item) =>
            String(item.id)
          }
          renderItem={renderCustomer}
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
                customersQuery.isRefetching
              }
              onRefresh={() =>
                void customersQuery.refetch()
              }
              colors={[colors.primary]}
            />
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <MaterialCommunityIcons
                name="account-search-outline"
                size={45}
                color={colors.textMuted}
              />

              <Text
                style={styles.emptyTitle}
              >
                No customers found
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
                {customersQuery.data
                  ?.total_pages ?? 1}
              </Text>

              <Pressable
                disabled={
                  page >=
                  (customersQuery.data
                    ?.total_pages ?? 1)
                }
                onPress={() =>
                  setPage((current) =>
                    Math.min(
                      customersQuery.data
                        ?.total_pages ??
                        current,
                      current + 1,
                    ),
                  )
                }
                style={[
                  styles.pageButton,
                  page >=
                    (customersQuery.data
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
  pageSummary: {
    color: colors.textMuted,
    fontSize: 10,
    marginHorizontal: 20,
    marginVertical: 10,
  },
  listContent: {
    paddingHorizontal: 18,
    paddingBottom: 25,
  },
  separator: {
    height: 10,
  },
  card: {
    padding: 14,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 17,
    backgroundColor: colors.surface,
  },
  cardHeader: {
    flexDirection: "row",
    gap: 11,
  },
  avatar: {
    width: 51,
    height: 51,
    flexShrink: 0,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 17,
    backgroundColor: colors.primarySoft,
  },
  avatarText: {
    color: colors.primary,
    fontSize: 16,
    fontWeight: "900",
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
  },
  customerName: {
    flex: 1,
    color: colors.text,
    fontSize: 14,
    fontWeight: "800",
  },
  customerEmail: {
    color: colors.textMuted,
    fontSize: 10,
    marginTop: 4,
  },
  customerPhone: {
    color: colors.textMuted,
    fontSize: 10,
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 7,
  },
  activeBadge: {
    backgroundColor: "#DCFCE7",
  },
  inactiveBadge: {
    backgroundColor: "#FEE2E2",
  },
  statusText: {
    fontSize: 7,
    fontWeight: "900",
  },
  activeText: {
    color: colors.success,
  },
  inactiveText: {
    color: colors.danger,
  },
  statsRow: {
    flexDirection: "row",
    gap: 9,
    marginTop: 13,
  },
  statBox: {
    flex: 1,
    minHeight: 59,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    padding: 10,
    borderRadius: 12,
    backgroundColor: colors.background,
  },
  statValue: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "800",
  },
  spentValue: {
    color: colors.success,
    fontSize: 11,
    fontWeight: "800",
  },
  statLabel: {
    color: colors.textMuted,
    fontSize: 8,
    marginTop: 2,
  },
  joinedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 12,
  },
  joinedText: {
    color: colors.textMuted,
    fontSize: 9,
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
  disabledButton: {
    opacity: 0.4,
  },
});
