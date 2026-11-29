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
  StyleSheet,
  Switch,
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
  getInventoryVariants,
} from "@/services/inventory-service";
import {
  updateProductVariant,
} from "@/services/product-service";
import {
  InventoryVariant,
} from "@/types/inventory";

export default function StockScreen() {
  const { token } = useAuth();
  const queryClient = useQueryClient();

  const [search, setSearch] =
    useState("");

  const [
    lowStockOnly,
    setLowStockOnly,
  ] = useState(false);

  const [
    selectedVariant,
    setSelectedVariant,
  ] =
    useState<InventoryVariant | null>(
      null,
    );

  const [
    newQuantity,
    setNewQuantity,
  ] = useState("");

  const [
    newThreshold,
    setNewThreshold,
  ] = useState("");

  const [note, setNote] =
    useState("");

  const [isSaving, setIsSaving] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const stockQuery = useQuery({
    queryKey: ["inventory-variants"],
    queryFn: () =>
      getInventoryVariants(token!),
    enabled: Boolean(token),
  });

  const variants = useMemo(
    () =>
      stockQuery.data ?? [],
    [stockQuery.data],
  );

  const lowStockCount =
    variants.filter(
      (variant) =>
        variant.stock_quantity <=
        variant.low_stock_threshold,
    ).length;

  const totalStock =
    variants.reduce(
      (total, variant) =>
        total +
        variant.stock_quantity,
      0,
    );

  const filteredVariants =
    useMemo(() => {
      const cleanSearch =
        search.trim().toLowerCase();

      return variants.filter(
        (variant) => {
          const matchesSearch =
            !cleanSearch ||
            variant.product_name
              .toLowerCase()
              .includes(cleanSearch) ||
            variant.variant_code
              .toLowerCase()
              .includes(cleanSearch) ||
            (
              variant.size ?? ""
            )
              .toLowerCase()
              .includes(cleanSearch) ||
            (
              variant.color_theme ??
              ""
            )
              .toLowerCase()
              .includes(cleanSearch);

          const matchesStock =
            !lowStockOnly ||
            variant.stock_quantity <=
              variant
                .low_stock_threshold;

          return (
            matchesSearch &&
            matchesStock
          );
        },
      );
    }, [
      variants,
      search,
      lowStockOnly,
    ]);

  function openEditor(
    variant: InventoryVariant,
  ) {
    setSelectedVariant(variant);
    setNewQuantity(
      String(
        variant.stock_quantity,
      ),
    );
    setNewThreshold(
      String(
        variant.low_stock_threshold,
      ),
    );
    setNote("");
    setError(null);
  }

  function closeEditor() {
    if (isSaving) {
      return;
    }

    setSelectedVariant(null);
    setError(null);
  }

  async function saveStock() {
    if (
      !token ||
      !selectedVariant
    ) {
      return;
    }

    const quantity =
      Number(newQuantity);

    const threshold =
      Number(newThreshold);

    if (
      !Number.isInteger(quantity) ||
      quantity < 0
    ) {
      setError(
        "Stock quantity must be zero or greater.",
      );
      return;
    }

    if (
      !Number.isInteger(threshold) ||
      threshold < 0
    ) {
      setError(
        "Warning level must be zero or greater.",
      );
      return;
    }

    const stockDifference =
      quantity -
      selectedVariant.stock_quantity;

    const thresholdChanged =
      threshold !==
      selectedVariant
        .low_stock_threshold;

    if (
      stockDifference === 0 &&
      !thresholdChanged
    ) {
      setError(
        "No stock changes were entered.",
      );
      return;
    }

    try {
      setIsSaving(true);
      setError(null);

      if (stockDifference !== 0) {
        await createInventoryAdjustment(
          token,
          {
            variant_id:
              selectedVariant
                .variant_id,
            change_amount:
              stockDifference,
            transaction_type:
              "ADJUSTMENT",
            note:
              note.trim() ||
              `Stock set from ${selectedVariant.stock_quantity} to ${quantity}`,
          },
        );
      }

      if (thresholdChanged) {
        await updateProductVariant(
          token,
          selectedVariant.variant_id,
          {
            low_stock_threshold:
              threshold,
          },
        );
      }

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: [
            "inventory-variants",
          ],
        }),
        queryClient.invalidateQueries({
          queryKey: [
            "inventory-history",
          ],
        }),
      ]);

      setSelectedVariant(null);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to update stock.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  function renderStockCard({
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
      <View style={styles.card}>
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
              <View style={styles.optionBadge}>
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
              <View style={styles.optionBadge}>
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

          <View style={styles.stockRow}>
            <View>
              <Text style={styles.stockLabel}>
                Current stock
              </Text>

              <Text
                style={[
                  styles.stockQuantity,
                  isLowStock &&
                    styles.lowStockQuantity,
                ]}
              >
                {item.stock_quantity}
              </Text>
            </View>

            <View style={styles.stockActions}>
              {isLowStock ? (
                <View
                  style={
                    styles.lowStockBadge
                  }
                >
                  <MaterialCommunityIcons
                    name="alert-outline"
                    size={14}
                    color={colors.danger}
                  />

                  <Text
                    style={
                      styles.lowStockText
                    }
                  >
                    Low
                  </Text>
                </View>
              ) : null}

              <Pressable
                onPress={() =>
                  openEditor(item)
                }
                style={styles.adjustButton}
              >
                <MaterialCommunityIcons
                  name="pencil-outline"
                  size={17}
                  color="#FFFFFF"
                />

                <Text
                  style={
                    styles.adjustButtonText
                  }
                >
                  Edit
                </Text>
              </Pressable>
            </View>
          </View>

          <Text style={styles.thresholdText}>
            Warning at{" "}
            {item.low_stock_threshold}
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
        "left",
        "right",
      ]}
    >
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>
            Stock
          </Text>

          <Text style={styles.subtitle}>
            Current product quantities
          </Text>
        </View>

        <View style={styles.headerIcon}>
          <MaterialCommunityIcons
            name="package-variant-closed"
            size={26}
            color={colors.primary}
          />
        </View>
      </View>

      <View style={styles.summaryRow}>
        <View style={styles.summaryCard}>
          <Text
            style={styles.summaryValue}
          >
            {totalStock}
          </Text>

          <Text
            style={styles.summaryLabel}
          >
            Total units
          </Text>
        </View>

        <View
          style={[
            styles.summaryCard,
            lowStockCount > 0 &&
              styles.warningSummary,
          ]}
        >
          <Text
            style={[
              styles.summaryValue,
              lowStockCount > 0 &&
                styles.warningValue,
            ]}
          >
            {lowStockCount}
          </Text>

          <Text
            style={styles.summaryLabel}
          >
            Low stock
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

      <View style={styles.filterRow}>
        <View>
          <Text style={styles.filterTitle}>
            Low-stock products only
          </Text>

          <Text style={styles.filterHelp}>
            Quantity at or below warning
          </Text>
        </View>

        <Switch
          value={lowStockOnly}
          onValueChange={setLowStockOnly}
          trackColor={{
            false: colors.border,
            true: colors.primarySoft,
          }}
          thumbColor={
            lowStockOnly
              ? colors.primary
              : colors.textMuted
          }
        />
      </View>

      {stockQuery.isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator
            size="large"
            color={colors.primary}
          />
        </View>
      ) : stockQuery.isError ? (
        <View style={styles.center}>
          <MaterialCommunityIcons
            name="alert-circle-outline"
            size={42}
            color={colors.danger}
          />

          <Text style={styles.errorTitle}>
            Stock could not be loaded
          </Text>

          <Pressable
            onPress={() =>
              void stockQuery.refetch()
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
          data={filteredVariants}
          keyExtractor={(item) =>
            String(item.variant_id)
          }
          renderItem={renderStockCard}
          contentContainerStyle={
            styles.listContent
          }
          ItemSeparatorComponent={() => (
            <View style={styles.separator} />
          )}
          refreshControl={
            <RefreshControl
              refreshing={
                stockQuery.isRefetching
              }
              onRefresh={() =>
                void stockQuery.refetch()
              }
              colors={[colors.primary]}
            />
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <MaterialCommunityIcons
                name="package-variant"
                size={43}
                color={colors.textMuted}
              />

              <Text style={styles.emptyTitle}>
                No stock items found
              </Text>
            </View>
          }
        />
      )}

      <Modal
        visible={
          selectedVariant !== null
        }
        transparent
        animationType="slide"
        onRequestClose={closeEditor}
      >
        <View style={styles.modalOverlay}>
          <SafeAreaContainer
            style={styles.modalSheet}
            edges={[
              "bottom",
              "left",
              "right",
            ]}
          >
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>
                  Edit Stock
                </Text>

                <Text
                  style={styles.modalSubtitle}
                  numberOfLines={1}
                >
                  {selectedVariant
                    ?.product_name}
                </Text>
              </View>

              <Pressable
                disabled={isSaving}
                onPress={closeEditor}
              >
                <MaterialCommunityIcons
                  name="close"
                  size={25}
                  color={colors.text}
                />
              </Pressable>
            </View>

            <Text style={styles.label}>
              New stock quantity
            </Text>

            <TextInput
              value={newQuantity}
              onChangeText={setNewQuantity}
              editable={!isSaving}
              keyboardType="number-pad"
              style={styles.input}
            />

            <Text style={styles.label}>
              Low-stock warning level
            </Text>

            <TextInput
              value={newThreshold}
              onChangeText={setNewThreshold}
              editable={!isSaving}
              keyboardType="number-pad"
              style={styles.input}
            />

            <Text style={styles.label}>
              Adjustment note
            </Text>

            <TextInput
              value={note}
              onChangeText={setNote}
              editable={!isSaving}
              multiline
              textAlignVertical="top"
              placeholder="Reason for the stock change"
              placeholderTextColor={
                colors.textMuted
              }
              style={[
                styles.input,
                styles.noteInput,
              ]}
            />

            {error ? (
              <View style={styles.errorBox}>
                <Text
                  style={styles.errorText}
                >
                  {error}
                </Text>
              </View>
            ) : null}

            <Pressable
              disabled={isSaving}
              onPress={() =>
                void saveStock()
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
                    style={styles.saveText}
                  >
                    Update Stock
                  </Text>
                </>
              )}
            </Pressable>
          </SafeAreaContainer>
        </View>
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
    paddingBottom: 10,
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
  warningSummary: {
    backgroundColor: "#FFF1F2",
  },
  summaryValue: {
    color: "#FFFFFF",
    fontSize: 23,
    fontWeight: "800",
  },
  warningValue: {
    color: colors.danger,
  },
  summaryLabel: {
    color: colors.onPrimaryMuted,
    fontSize: 11,
    marginTop: 3,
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
    minHeight: 57,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginHorizontal: 18,
    marginVertical: 10,
    paddingHorizontal: 13,
    borderRadius: 14,
    backgroundColor: colors.surface,
  },
  filterTitle: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "800",
  },
  filterHelp: {
    color: colors.textMuted,
    fontSize: 10,
    marginTop: 2,
  },
  listContent: {
    paddingHorizontal: 18,
    paddingBottom: 25,
  },
  separator: {
    height: 10,
  },
  card: {
    flexDirection: "row",
    gap: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 17,
    backgroundColor: colors.surface,
  },
  thumbnail: {
    width: 77,
    height: 98,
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
  stockRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    marginTop: 8,
  },
  stockLabel: {
    color: colors.textMuted,
    fontSize: 9,
  },
  stockQuantity: {
    color: colors.success,
    fontSize: 23,
    fontWeight: "800",
  },
  lowStockQuantity: {
    color: colors.danger,
  },
  stockActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  lowStockBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingHorizontal: 6,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: "#FEE2E2",
  },
  lowStockText: {
    color: colors.danger,
    fontSize: 9,
    fontWeight: "800",
  },
  adjustButton: {
    minHeight: 34,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    borderRadius: 10,
    backgroundColor: colors.primary,
  },
  adjustButtonText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "800",
  },
  thresholdText: {
    color: colors.textMuted,
    fontSize: 9,
    marginTop: 3,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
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
    paddingVertical: 70,
  },
  emptyTitle: {
    color: colors.text,
    fontWeight: "800",
    marginTop: 10,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor:
      "rgba(0,0,0,0.44)",
  },
  modalSheet: {
    padding: 18,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: colors.surface,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 18,
  },
  modalTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "800",
  },
  modalSubtitle: {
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
