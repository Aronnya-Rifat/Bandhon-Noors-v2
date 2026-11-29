import {
  MaterialCommunityIcons,
} from "@expo/vector-icons";
import {
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { Image } from "expo-image";
import {
  useMemo,
  useState,
} from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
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
  createInventoryAdjustment,
  getInventoryHistory,
  getInventoryVariants,
} from "@/services/inventory-service";
import {
  InventoryTransaction,
  InventoryTransactionType,
  InventoryVariant,
} from "@/types/inventory";

type ManualTransactionType =
  | "STOCK_IN"
  | "STOCK_OUT"
  | "RETURN"
  | "ADJUSTMENT";

const transactionOptions: {
  type: ManualTransactionType;
  label: string;
  icon:
    | "package-down"
    | "package-up"
    | "backup-restore"
    | "tune-variant";
}[] = [
  {
    type: "STOCK_IN",
    label: "Stock In",
    icon: "package-down",
  },
  {
    type: "STOCK_OUT",
    label: "Stock Out",
    icon: "package-up",
  },
  {
    type: "RETURN",
    label: "Return",
    icon: "backup-restore",
  },
  {
    type: "ADJUSTMENT",
    label: "Correction",
    icon: "tune-variant",
  },
];

function transactionLabel(
  type: InventoryTransactionType,
) {
  const labels: Record<
    InventoryTransactionType,
    string
  > = {
    STOCK_IN: "Stock In",
    STOCK_OUT: "Stock Out",
    ORDER: "Order",
    RETURN: "Return",
    ADJUSTMENT: "Correction",
  };

  return labels[type];
}

function transactionIcon(
  type: InventoryTransactionType,
):
  | "package-down"
  | "package-up"
  | "cart-outline"
  | "backup-restore"
  | "tune-variant" {
  const icons: Record<
    InventoryTransactionType,
    | "package-down"
    | "package-up"
    | "cart-outline"
    | "backup-restore"
    | "tune-variant"
  > = {
    STOCK_IN: "package-down",
    STOCK_OUT: "package-up",
    ORDER: "cart-outline",
    RETURN: "backup-restore",
    ADJUSTMENT: "tune-variant",
  };

  return icons[type];
}

function formatTransactionDate(
  value: string,
) {
  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return value;
  }

  return date.toLocaleString();
}

export default function InventoryScreen() {
  const { token } = useAuth();
  const queryClient = useQueryClient();

  const [search, setSearch] =
    useState("");

  const [
    selectedVariant,
    setSelectedVariant,
  ] =
    useState<InventoryVariant | null>(
      null,
    );

  const [
    transactionType,
    setTransactionType,
  ] =
    useState<ManualTransactionType>(
      "STOCK_IN",
    );

  const [quantity, setQuantity] =
    useState("");

  const [note, setNote] =
    useState("");

  const [formOpen, setFormOpen] =
    useState(false);

  const [isSaving, setIsSaving] =
    useState(false);

  const [formError, setFormError] =
    useState<string | null>(null);

  const variantsQuery = useQuery({
    queryKey: ["inventory-variants"],
    queryFn: () =>
      getInventoryVariants(token!),
    enabled: Boolean(token),
  });

  const historyQuery = useQuery({
    queryKey: [
      "inventory-history",
      selectedVariant?.variant_id,
    ],
    queryFn: () =>
      getInventoryHistory(
        token!,
        selectedVariant!.variant_id,
      ),
    enabled: Boolean(
      token && selectedVariant,
    ),
  });

  const variants = useMemo(
    () =>
      variantsQuery.data ?? [],
    [variantsQuery.data],
  );

  const filteredVariants =
    useMemo(() => {
      const cleanSearch =
        search.trim().toLowerCase();

      if (!cleanSearch) {
        return variants;
      }

      return variants.filter(
        (variant) =>
          variant.product_name
            .toLowerCase()
            .includes(cleanSearch) ||
          variant.variant_code
            .toLowerCase()
            .includes(cleanSearch) ||
          (variant.size ?? "")
            .toLowerCase()
            .includes(cleanSearch) ||
          (variant.color_theme ?? "")
            .toLowerCase()
            .includes(cleanSearch),
      );
    }, [search, variants]);

  function openHistory(
    variant: InventoryVariant,
  ) {
    setSelectedVariant(variant);
    setFormOpen(false);
    setQuantity("");
    setNote("");
    setFormError(null);
  }

  function closeHistory() {
    if (isSaving) {
      return;
    }

    setSelectedVariant(null);
    setFormOpen(false);
    setFormError(null);
  }

  function openTransactionForm(
    type: ManualTransactionType,
  ) {
    setTransactionType(type);
    setQuantity("");
    setNote("");
    setFormError(null);
    setFormOpen(true);
  }

  async function saveTransaction() {
    if (
      !token ||
      !selectedVariant
    ) {
      return;
    }

    const enteredAmount =
      Number(quantity);

    if (
      !Number.isInteger(enteredAmount) ||
      enteredAmount === 0
    ) {
      setFormError(
        transactionType ===
          "ADJUSTMENT"
          ? "Enter a whole positive or negative correction."
          : "Quantity must be a whole number greater than zero.",
      );
      return;
    }

    if (
      transactionType !==
        "ADJUSTMENT" &&
      enteredAmount < 0
    ) {
      setFormError(
        "Enter the quantity without a minus sign.",
      );
      return;
    }

    let changeAmount =
      enteredAmount;

    if (
      transactionType ===
      "STOCK_OUT"
    ) {
      changeAmount =
        -Math.abs(enteredAmount);
    }

    if (
      transactionType ===
        "STOCK_IN" ||
      transactionType === "RETURN"
    ) {
      changeAmount =
        Math.abs(enteredAmount);
    }

    const resultingStock =
      selectedVariant.stock_quantity +
      changeAmount;

    if (resultingStock < 0) {
      setFormError(
        `This would reduce stock below zero. Current stock is ${selectedVariant.stock_quantity}.`,
      );
      return;
    }

    try {
      setIsSaving(true);
      setFormError(null);

      await createInventoryAdjustment(
        token,
        {
          variant_id:
            selectedVariant.variant_id,
          change_amount:
            changeAmount,
          transaction_type:
            transactionType,
          note:
            note.trim() ||
            undefined,
        },
      );

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: [
            "inventory-variants",
          ],
        }),
        queryClient.invalidateQueries({
          queryKey: [
            "inventory-history",
            selectedVariant.variant_id,
          ],
        }),
      ]);

      setSelectedVariant(
        (current) =>
          current
            ? {
                ...current,
                stock_quantity:
                  resultingStock,
              }
            : null,
      );

      setFormOpen(false);
      setQuantity("");
      setNote("");
    } catch (requestError) {
      setFormError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to save inventory movement.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  function renderVariantCard({
    item,
  }: {
    item: InventoryVariant;
  }) {
    const imageUrl =
      resolveMediaUrl(
        item.thumbnail_url,
      );

    const isLowStock =
      item.stock_quantity <=
      item.low_stock_threshold;

    return (
      <Pressable
        onPress={() =>
          openHistory(item)
        }
        style={({ pressed }) => [
          styles.variantCard,
          pressed &&
            styles.pressedCard,
        ]}
      >
        <View style={styles.thumbnail}>
          {imageUrl ? (
            <Image
              source={imageUrl}
              style={styles.image}
              contentFit="cover"
            />
          ) : (
            <MaterialCommunityIcons
              name="image-off-outline"
              size={29}
              color={colors.textMuted}
            />
          )}
        </View>

        <View style={styles.cardContent}>
          <Text
            style={styles.productName}
            numberOfLines={2}
          >
            {item.product_name}
          </Text>

          <Text
            style={styles.variantCode}
            numberOfLines={1}
          >
            {item.variant_code}
          </Text>

          <View style={styles.optionRow}>
            {item.size ? (
              <View
                style={
                  styles.optionBadge
                }
              >
                <Text
                  style={
                    styles.optionText
                  }
                >
                  {item.size}
                </Text>
              </View>
            ) : null}

            {item.color_theme ? (
              <View
                style={
                  styles.optionBadge
                }
              >
                <Text
                  style={
                    styles.optionText
                  }
                >
                  {item.color_theme}
                </Text>
              </View>
            ) : null}
          </View>

          <View style={styles.cardBottom}>
            <View>
              <Text
                style={
                  styles.stockLabel
                }
              >
                Current stock
              </Text>

              <Text
                style={[
                  styles.stockValue,
                  isLowStock &&
                    styles.lowStockValue,
                ]}
              >
                {item.stock_quantity}
              </Text>
            </View>

            <View
              style={
                styles.historyButton
              }
            >
              <MaterialCommunityIcons
                name="history"
                size={17}
                color="#FFFFFF"
              />

              <Text
                style={
                  styles.historyButtonText
                }
              >
                History
              </Text>
            </View>
          </View>
        </View>
      </Pressable>
    );
  }

  function renderTransaction({
    item,
  }: {
    item: InventoryTransaction;
  }) {
    const isPositive =
      item.change_amount > 0;

    return (
      <View
        style={styles.transactionCard}
      >
        <View
          style={[
            styles.transactionIcon,
            isPositive
              ? styles.positiveIcon
              : styles.negativeIcon,
          ]}
        >
          <MaterialCommunityIcons
            name={transactionIcon(
              item.transaction_type,
            )}
            size={21}
            color={
              isPositive
                ? colors.success
                : colors.danger
            }
          />
        </View>

        <View
          style={
            styles.transactionContent
          }
        >
          <View
            style={
              styles.transactionTop
            }
          >
            <Text
              style={
                styles.transactionTitle
              }
            >
              {transactionLabel(
                item.transaction_type,
              )}
            </Text>

            <Text
              style={[
                styles.changeAmount,
                isPositive
                  ? styles.positiveAmount
                  : styles.negativeAmount,
              ]}
            >
              {isPositive ? "+" : ""}
              {item.change_amount}
            </Text>
          </View>

          <Text
            style={
              styles.transactionDate
            }
          >
            {formatTransactionDate(
              item.created_at,
            )}
          </Text>

          {item.note ? (
            <Text
              style={
                styles.transactionNote
              }
            >
              {item.note}
            </Text>
          ) : null}

          {item.created_by ? (
            <Text
              style={
                styles.createdBy
              }
            >
              Administrator #
              {item.created_by}
            </Text>
          ) : (
            <Text
              style={
                styles.createdBy
              }
            >
              System transaction
            </Text>
          )}
        </View>
      </View>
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
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>
            Inventory
          </Text>

          <Text style={styles.subtitle}>
            Record and review stock
            movements
          </Text>
        </View>

        <View style={styles.headerIcon}>
          <MaterialCommunityIcons
            name="clipboard-list-outline"
            size={26}
            color={colors.primary}
          />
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
          onChangeText={setSearch}
          placeholder="Search product or code"
          placeholderTextColor={
            colors.textMuted
          }
          autoCapitalize="none"
          style={styles.searchInput}
        />

        {search ? (
          <Pressable
            onPress={() =>
              setSearch("")
            }
          >
            <MaterialCommunityIcons
              name="close-circle"
              size={20}
              color={colors.textMuted}
            />
          </Pressable>
        ) : null}
      </View>

      <Text style={styles.resultText}>
        {filteredVariants.length}{" "}
        {filteredVariants.length === 1
          ? "variant"
          : "variants"}
      </Text>

      {variantsQuery.isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator
            size="large"
            color={colors.primary}
          />
        </View>
      ) : variantsQuery.isError ? (
        <View style={styles.center}>
          <MaterialCommunityIcons
            name="alert-circle-outline"
            size={44}
            color={colors.danger}
          />

          <Text
            style={styles.errorTitle}
          >
            Inventory could not be
            loaded
          </Text>

          <Pressable
            onPress={() =>
              void variantsQuery.refetch()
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
          data={filteredVariants}
          keyExtractor={(item) =>
            String(item.variant_id)
          }
          renderItem={renderVariantCard}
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
                variantsQuery.isRefetching
              }
              onRefresh={() =>
                void variantsQuery.refetch()
              }
              colors={[colors.primary]}
            />
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <MaterialCommunityIcons
                name="clipboard-search-outline"
                size={45}
                color={colors.textMuted}
              />

              <Text
                style={styles.emptyTitle}
              >
                No inventory items
                found
              </Text>
            </View>
          }
        />
      )}

      <Modal
        visible={
          selectedVariant !== null
        }
        animationType="slide"
        onRequestClose={closeHistory}
      >
        <SafeAreaContainer
          style={styles.historyScreen}
          edges={[
            "top",
            "bottom",
            "left",
            "right",
          ]}
        >
          <View
            style={styles.modalHeader}
          >
            <Pressable
              onPress={closeHistory}
              style={
                styles.backButton
              }
            >
              <MaterialCommunityIcons
                name="arrow-left"
                size={24}
                color={colors.text}
              />
            </Pressable>

            <View
              style={
                styles.modalHeading
              }
            >
              <Text
                style={styles.modalTitle}
              >
                Inventory History
              </Text>

              <Text
                style={
                  styles.modalSubtitle
                }
                numberOfLines={1}
              >
                {
                  selectedVariant
                    ?.product_name
                }
              </Text>
            </View>
          </View>

          {selectedVariant ? (
            <View
              style={
                styles.selectedSummary
              }
            >
              <View style={{ flex: 1 }}>
                <Text
                  style={
                    styles.selectedCode
                  }
                >
                  {
                    selectedVariant.variant_code
                  }
                </Text>

                <Text
                  style={
                    styles.selectedOptions
                  }
                >
                  {[
                    selectedVariant.size,
                    selectedVariant.color_theme,
                  ]
                    .filter(Boolean)
                    .join(" • ") ||
                    "Default variant"}
                </Text>
              </View>

              <View
                style={
                  styles.currentStockBox
                }
              >
                <Text
                  style={
                    styles.currentStockLabel
                  }
                >
                  STOCK
                </Text>

                <Text
                  style={
                    styles.currentStockValue
                  }
                >
                  {
                    selectedVariant.stock_quantity
                  }
                </Text>
              </View>
            </View>
          ) : null}

          <View
            style={styles.actionSection}
          >
            <Text
              style={styles.sectionTitle}
            >
              Record Movement
            </Text>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={
                false
              }
              contentContainerStyle={
                styles.actionRow
              }
            >
              {transactionOptions.map(
                (option) => (
                  <Pressable
                    key={option.type}
                    onPress={() =>
                      openTransactionForm(
                        option.type,
                      )
                    }
                    style={
                      styles.actionButton
                    }
                  >
                    <MaterialCommunityIcons
                      name={option.icon}
                      size={20}
                      color={
                        colors.primary
                      }
                    />

                    <Text
                      style={
                        styles.actionText
                      }
                    >
                      {option.label}
                    </Text>
                  </Pressable>
                ),
              )}
            </ScrollView>
          </View>

          <View
            style={styles.historyTitleRow}
          >
            <Text
              style={styles.sectionTitle}
            >
              Recent Movements
            </Text>

            <Pressable
              onPress={() =>
                void historyQuery.refetch()
              }
            >
              <MaterialCommunityIcons
                name="refresh"
                size={21}
                color={colors.primary}
              />
            </Pressable>
          </View>

          {historyQuery.isLoading ? (
            <View style={styles.center}>
              <ActivityIndicator
                size="large"
                color={colors.primary}
              />
            </View>
          ) : historyQuery.isError ? (
            <View style={styles.center}>
              <Text
                style={styles.errorTitle}
              >
                History could not be
                loaded
              </Text>

              <Pressable
                onPress={() =>
                  void historyQuery.refetch()
                }
                style={
                  styles.retryButton
                }
              >
                <Text
                  style={
                    styles.retryText
                  }
                >
                  Try again
                </Text>
              </Pressable>
            </View>
          ) : (
            <FlatList
              data={
                historyQuery.data ?? []
              }
              keyExtractor={(item) =>
                String(item.id)
              }
              renderItem={
                renderTransaction
              }
              contentContainerStyle={
                styles.historyList
              }
              ItemSeparatorComponent={() => (
                <View
                  style={
                    styles.separator
                  }
                />
              )}
              ListEmptyComponent={
                <View
                  style={styles.empty}
                >
                  <MaterialCommunityIcons
                    name="history"
                    size={44}
                    color={
                      colors.textMuted
                    }
                  />

                  <Text
                    style={
                      styles.emptyTitle
                    }
                  >
                    No inventory
                    movements yet
                  </Text>
                </View>
              }
            />
          )}

          <Modal
            visible={formOpen}
            transparent
            animationType="slide"
            onRequestClose={() => {
            if (!isSaving) {
              setFormOpen(false);
            }
          }}
          >
            <View
              style={
                styles.formOverlay
              }
            >
              <SafeAreaContainer
                style={
                  styles.formSheet
                }
                edges={[
                  "bottom",
                  "left",
                  "right",
                ]}
              >
                <View
                  style={
                    styles.formHeader
                  }
                >
                  <View
                    style={{ flex: 1 }}
                  >
                    <Text
                      style={
                        styles.formTitle
                      }
                    >
                      {transactionLabel(
                        transactionType,
                      )}
                    </Text>

                    <Text
                      style={
                        styles.formSubtitle
                      }
                      numberOfLines={1}
                    >
                      {
                        selectedVariant
                          ?.product_name
                      }
                    </Text>
                  </View>

                  <Pressable
                    disabled={isSaving}
                    onPress={() =>
                      setFormOpen(false)
                    }
                  >
                    <MaterialCommunityIcons
                      name="close"
                      size={25}
                      color={colors.text}
                    />
                  </Pressable>
                </View>

                <Text
                  style={styles.label}
                >
                  {transactionType ===
                  "ADJUSTMENT"
                    ? "Correction amount"
                    : "Quantity"}
                </Text>

                <TextInput
                  value={quantity}
                  onChangeText={
                    setQuantity
                  }
                  editable={!isSaving}
                  keyboardType={
                    transactionType ===
                    "ADJUSTMENT"
                      ? "numbers-and-punctuation"
                      : "number-pad"
                  }
                  placeholder={
                    transactionType ===
                    "ADJUSTMENT"
                      ? "Example: 5 or -3"
                      : "Enter quantity"
                  }
                  placeholderTextColor={
                    colors.textMuted
                  }
                  style={styles.input}
                />

                {transactionType ===
                "ADJUSTMENT" ? (
                  <Text
                    style={
                      styles.inputHelp
                    }
                  >
                    Use a positive number
                    to add stock or a
                    negative number to
                    remove stock.
                  </Text>
                ) : null}

                <Text
                  style={styles.label}
                >
                  Note
                </Text>

                <TextInput
                  value={note}
                  onChangeText={setNote}
                  editable={!isSaving}
                  multiline
                  textAlignVertical="top"
                  placeholder="Reason or reference"
                  placeholderTextColor={
                    colors.textMuted
                  }
                  style={[
                    styles.input,
                    styles.noteInput,
                  ]}
                />

                {formError ? (
                  <View
                    style={
                      styles.errorBox
                    }
                  >
                    <Text
                      style={
                        styles.errorText
                      }
                    >
                      {formError}
                    </Text>
                  </View>
                ) : null}

                <Pressable
                  disabled={isSaving}
                  onPress={() =>
                    void saveTransaction()
                  }
                  style={[
                    styles.saveButton,
                    isSaving &&
                      styles.disabledButton,
                  ]}
                >
                  {isSaving ? (
                    <ActivityIndicator
                      color="#FFFFFF"
                    />
                  ) : (
                    <>
                      <MaterialCommunityIcons
                        name="content-save-outline"
                        size={21}
                        color="#FFFFFF"
                      />

                      <Text
                        style={
                          styles.saveText
                        }
                      >
                        Save Movement
                      </Text>
                    </>
                  )}
                </Pressable>
              </SafeAreaContainer>
            </View>
          </Modal>
        </SafeAreaContainer>
      </Modal>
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
  headerIcon: {
    width: 46,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    backgroundColor: colors.primarySoft,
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
  resultText: {
    color: colors.textMuted,
    fontSize: 11,
    marginHorizontal: 20,
    marginVertical: 10,
  },
  listContent: {
    paddingHorizontal: 18,
    paddingBottom: 26,
  },
  separator: {
    height: 10,
  },
  variantCard: {
    flexDirection: "row",
    gap: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 17,
    backgroundColor: colors.surface,
  },
  pressedCard: {
    opacity: 0.78,
  },
  thumbnail: {
    width: 77,
    height: 101,
    flexShrink: 0,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderRadius: 13,
    backgroundColor: colors.primarySoft,
  },
  image: {
    width: "100%",
    height: "100%",
  },
  cardContent: {
    flex: 1,
    minWidth: 0,
  },
  productName: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "800",
    lineHeight: 20,
  },
  variantCode: {
    color: colors.textMuted,
    fontSize: 10,
    marginTop: 2,
  },
  optionRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 5,
    marginTop: 6,
  },
  optionBadge: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 7,
    backgroundColor: colors.primarySoft,
  },
  optionText: {
    color: colors.primaryDark,
    fontSize: 9,
    fontWeight: "700",
  },
  cardBottom: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    marginTop: 7,
  },
  stockLabel: {
    color: colors.textMuted,
    fontSize: 9,
  },
  stockValue: {
    color: colors.success,
    fontSize: 22,
    fontWeight: "800",
  },
  lowStockValue: {
    color: colors.danger,
  },
  historyButton: {
    minHeight: 34,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 11,
    borderRadius: 10,
    backgroundColor: colors.primary,
  },
  historyButtonText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontWeight: "800",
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
  historyScreen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  modalHeader: {
    minHeight: 69,
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  backButton: {
    width: 41,
    height: 41,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
  },
  modalHeading: {
    flex: 1,
  },
  modalTitle: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "800",
  },
  modalSubtitle: {
    color: colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  selectedSummary: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    margin: 16,
    padding: 14,
    borderRadius: 16,
    backgroundColor: colors.primary,
  },
  selectedCode: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },
  selectedOptions: {
    color: colors.onPrimaryMuted,
    fontSize: 11,
    marginTop: 4,
  },
  currentStockBox: {
    minWidth: 72,
    alignItems: "center",
    paddingHorizontal: 13,
    paddingVertical: 9,
    borderRadius: 12,
    backgroundColor:
      "rgba(255,255,255,0.16)",
  },
  currentStockLabel: {
    color: colors.onPrimaryMuted,
    fontSize: 8,
    fontWeight: "800",
  },
  currentStockValue: {
    color: "#FFFFFF",
    fontSize: 24,
    fontWeight: "800",
  },
  actionSection: {
    marginBottom: 14,
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "800",
    marginHorizontal: 18,
    marginBottom: 9,
  },
  actionRow: {
    gap: 8,
    paddingHorizontal: 18,
  },
  actionButton: {
    minWidth: 102,
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.surface,
  },
  actionText: {
    color: colors.primaryDark,
    fontSize: 10,
    fontWeight: "800",
  },
  historyTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingRight: 20,
  },
  historyList: {
    paddingHorizontal: 18,
    paddingBottom: 25,
  },
  transactionCard: {
    flexDirection: "row",
    gap: 11,
    padding: 13,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 15,
    backgroundColor: colors.surface,
  },
  transactionIcon: {
    width: 43,
    height: 43,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
  },
  positiveIcon: {
    backgroundColor: "#DCFCE7",
  },
  negativeIcon: {
    backgroundColor: "#FEE2E2",
  },
  transactionContent: {
    flex: 1,
  },
  transactionTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
  },
  transactionTitle: {
    flex: 1,
    color: colors.text,
    fontSize: 13,
    fontWeight: "800",
  },
  changeAmount: {
    fontSize: 16,
    fontWeight: "800",
  },
  positiveAmount: {
    color: colors.success,
  },
  negativeAmount: {
    color: colors.danger,
  },
  transactionDate: {
    color: colors.textMuted,
    fontSize: 9,
    marginTop: 2,
  },
  transactionNote: {
    color: colors.text,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 7,
  },
  createdBy: {
    color: colors.textMuted,
    fontSize: 9,
    marginTop: 6,
  },
  formOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor:
      "rgba(0,0,0,0.46)",
  },
  formSheet: {
    padding: 18,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: colors.surface,
  },
  formHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 18,
  },
  formTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "800",
  },
  formSubtitle: {
    color: colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  label: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 6,
  },
  input: {
    minHeight: 48,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    color: colors.text,
    fontSize: 14,
    marginBottom: 14,
  },
  inputHelp: {
    color: colors.textMuted,
    fontSize: 10,
    lineHeight: 15,
    marginTop: -8,
    marginBottom: 14,
  },
  noteInput: {
    minHeight: 83,
    paddingTop: 11,
  },
  errorBox: {
    padding: 12,
    marginBottom: 14,
    borderRadius: 11,
    backgroundColor: "#FEE2E2",
  },
  errorText: {
    color: colors.danger,
    fontSize: 12,
  },
  saveButton: {
    minHeight: 53,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    borderRadius: 14,
    backgroundColor: colors.primary,
  },
  saveText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
  },
  disabledButton: {
    opacity: 0.55,
  },
});
