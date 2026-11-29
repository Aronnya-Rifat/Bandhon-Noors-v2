import {
  MaterialCommunityIcons,
} from "@expo/vector-icons";
import {
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  router,
} from "expo-router";
import {
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  SafeAreaView as SafeAreaContainer,
} from "react-native-safe-area-context";

import {
  ProductImageEditor,
} from "@/components/product/ProductImageEditor";
import {
  ProductVariantEditor,
} from "@/components/product/ProductVariantEditor";
import { colors } from "@/constants/theme";
import { useAuth } from "@/providers/AuthProvider";
import {
  getCategories,
  orderCategories,
} from "@/services/category-service";
import {
  createProduct,
  createProductVariant,
  deleteProductMedia,
  deleteProductVariant,
  getAdminProduct,
  getProductMedia,
  getProductVariants,
  updateProduct,
  updateProductVariant,
  uploadProductImage,
} from "@/services/product-service";
import {
  ProductImageDraft,
  ProductMedia,
  ProductVariantDraft,
} from "@/types/product";

interface ProductFormProps {
  productId?: number;
}

function optionalNumber(
  value: string,
): number | null {
  if (!value.trim()) {
    return null;
  }

  const parsed = Number(value);

  return Number.isFinite(parsed)
    ? parsed
    : null;
}

export function ProductForm({
  productId,
}: ProductFormProps) {
  const { token } = useAuth();
  const queryClient = useQueryClient();

  const isEditing =
    typeof productId === "number";

  const [name, setName] = useState("");
  const [description, setDescription] =
    useState("");
  const [price, setPrice] = useState("");
  const [weight, setWeight] =
    useState("");
  const [sizeChart, setSizeChart] =
    useState("");

  const [categoryId, setCategoryId] =
    useState<number | null>(null);

  const [hasVariants, setHasVariants] =
    useState(false);

  const [initialStock, setInitialStock] =
    useState("0");

  const [
    lowStockThreshold,
    setLowStockThreshold,
  ] = useState("5");

  const [isFeatured, setIsFeatured] =
    useState(false);

  const [isActive, setIsActive] =
    useState(true);

  const [variants, setVariants] =
    useState<ProductVariantDraft[]>([]);

  const [
    originalVariantIds,
    setOriginalVariantIds,
  ] = useState<number[]>([]);

  const [
    existingMedia,
    setExistingMedia,
  ] = useState<ProductMedia[]>([]);

  const [
    deletedMediaIds,
    setDeletedMediaIds,
  ] = useState<number[]>([]);

  const [
    pendingImages,
    setPendingImages,
  ] = useState<ProductImageDraft[]>([]);

  const [
    categoryModalVisible,
    setCategoryModalVisible,
  ] = useState(false);

  const [isSaving, setIsSaving] =
    useState(false);

  const [formError, setFormError] =
    useState<string | null>(null);

  const categoriesQuery = useQuery({
    queryKey: ["categories"],
    queryFn: getCategories,
  });

  const productQuery = useQuery({
    queryKey: [
      "admin-product",
      productId,
    ],
    queryFn: () =>
      getAdminProduct(
        token!,
        productId!,
      ),
    enabled:
      Boolean(token) && isEditing,
  });

  const variantsQuery = useQuery({
    queryKey: [
      "product-variants",
      productId,
    ],
    queryFn: () =>
      getProductVariants(productId!),
    enabled: isEditing,
  });

  const mediaQuery = useQuery({
    queryKey: [
      "product-media",
      productId,
    ],
    queryFn: () =>
      getProductMedia(productId!),
    enabled: isEditing,
  });

  const orderedCategories =
    useMemo(
      () =>
        orderCategories(
          categoriesQuery.data ?? [],
        ),
      [categoriesQuery.data],
    );

  const selectedCategory =
    orderedCategories.find(
      (category) =>
        category.id === categoryId,
    );

  useEffect(() => {
    const product = productQuery.data;

    if (!product) {
      return;
    }

    // API data is intentionally copied into editable form state.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setName(product.name);
    setDescription(
      product.description ?? "",
    );
    setPrice(String(product.price));
    setWeight(
      product.weight === null
        ? ""
        : String(product.weight),
    );
    setSizeChart(
      product.size_chart ?? "",
    );
    setCategoryId(
      product.category_id,
    );
    setHasVariants(
      product.has_variants,
    );
    setIsFeatured(
      product.is_featured,
    );
    setIsActive(
      product.is_active,
    );
  }, [productQuery.data]);

  useEffect(() => {
    if (!variantsQuery.data) {
      return;
    }

    // API variants are intentionally copied into editable form state.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setVariants(
      variantsQuery.data.map(
        (variant) => ({
          clientId:
            `saved-${variant.id}`,
          id: variant.id,
          variantCode:
            variant.variant_code,
          colorTheme:
            variant.color_theme ?? "",
          size:
            variant.size ?? "",
          stockQuantity:
            String(
              variant.stock_quantity,
            ),
          lowStockThreshold:
            String(
              variant
                .low_stock_threshold,
            ),
          additionalPrice:
            variant.additional_price ===
            null
              ? ""
              : String(
                  variant
                    .additional_price,
                ),
        }),
      ),
    );

    setOriginalVariantIds(
      variantsQuery.data.map(
        (variant) => variant.id,
      ),
    );
  }, [variantsQuery.data]);

  useEffect(() => {
    if (mediaQuery.data) {
      // API media is intentionally copied into editable form state.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setExistingMedia(
        mediaQuery.data,
      );
    }
  }, [mediaQuery.data]);

  function validateVariants():
    string | null {
    if (!hasVariants) {
      return null;
    }

    if (variants.length === 0) {
      return (
        "Add at least one product variant."
      );
    }

    for (
      let index = 0;
      index < variants.length;
      index += 1
    ) {
      const variant =
        variants[index];

      if (
        !variant.size.trim() &&
        !variant.colorTheme.trim()
      ) {
        return (
          `Variant ${index + 1} needs ` +
          "a size or colour."
        );
      }

      const stock = Number(
        variant.stockQuantity,
      );

      const threshold = Number(
        variant.lowStockThreshold,
      );

      if (
        !Number.isInteger(stock) ||
        stock < 0
      ) {
        return (
          `Variant ${index + 1} has ` +
          "invalid stock."
        );
      }

      if (
        !Number.isInteger(threshold) ||
        threshold < 0
      ) {
        return (
          `Variant ${index + 1} has ` +
          "an invalid warning level."
        );
      }
    }

    return null;
  }

  async function handleSave() {
    if (!token) {
      return;
    }

    const cleanName = name.trim();
    const numericPrice = Number(price);
    const numericInitialStock =
      Number(initialStock);
    const numericThreshold =
      Number(lowStockThreshold);

    if (cleanName.length < 2) {
      setFormError(
        "Enter a valid product name.",
      );
      return;
    }

    if (!categoryId) {
      setFormError(
        "Select a category.",
      );
      return;
    }

    if (
      !Number.isFinite(numericPrice) ||
      numericPrice <= 0
    ) {
      setFormError(
        "Enter a valid product price.",
      );
      return;
    }

    if (
      !hasVariants &&
      !isEditing &&
      (
        !Number.isInteger(
          numericInitialStock,
        ) ||
        numericInitialStock < 0
      )
    ) {
      setFormError(
        "Initial stock must be zero or greater.",
      );
      return;
    }

    if (
      !Number.isInteger(
        numericThreshold,
      ) ||
      numericThreshold < 0
    ) {
      setFormError(
        "Low-stock warning must be zero or greater.",
      );
      return;
    }

    const variantError =
      validateVariants();

    if (variantError) {
      setFormError(variantError);
      return;
    }

    try {
      setIsSaving(true);
      setFormError(null);

      const commonData = {
        category_id: categoryId,
        name: cleanName,
        description:
          description.trim() || null,
        price: numericPrice,
        weight:
          optionalNumber(weight),
        size_chart:
          sizeChart.trim() || null,
        is_featured: isFeatured,
        has_variants: hasVariants,
      };

      const savedProduct =
        isEditing
          ? await updateProduct(
              token,
              productId,
              {
                ...commonData,
                is_active: isActive,
              },
            )
          : await createProduct(
              token,
              {
                ...commonData,
                initial_stock:
                  hasVariants
                    ? 0
                    : numericInitialStock,
                low_stock_threshold:
                  numericThreshold,
              },
            );

      if (hasVariants) {
        const activeSavedIds =
          variants
            .map(
              (variant) =>
                variant.id,
            )
            .filter(
              (
                id,
              ): id is number =>
                typeof id ===
                "number",
            );

        const deletedVariantIds =
          originalVariantIds.filter(
            (id) =>
              !activeSavedIds.includes(
                id,
              ),
          );

        for (
          const variantId
          of deletedVariantIds
        ) {
          await deleteProductVariant(
            token,
            variantId,
          );
        }

        for (
          let index = 0;
          index < variants.length;
          index += 1
        ) {
          const variant =
            variants[index];

          

          const variantData = {
            variant_code:
              variant.variantCode.trim() ||
              undefined,
            color_theme:
              variant.colorTheme.trim() ||
              null,
            size:
              variant.size.trim() ||
              null,
            stock_quantity:
              Number(
                variant.stockQuantity,
              ),
            low_stock_threshold:
              Number(
                variant
                  .lowStockThreshold,
              ),
            additional_price:
              optionalNumber(
                variant
                  .additionalPrice,
              ),
          };

          if (variant.id) {
            await updateProductVariant(
              token,
              variant.id,
              variantData,
            );
          } else {
            await createProductVariant(
              token,
              savedProduct.id,
              variantData,
            );
          }
        }
      }

      for (
        const mediaId
        of deletedMediaIds
      ) {
        await deleteProductMedia(
          token,
          mediaId,
        );
      }

      const remainingMediaCount =
        existingMedia.filter(
          (media) =>
            !deletedMediaIds.includes(
              media.id,
            ),
        ).length;

      for (
        let index = 0;
        index < pendingImages.length;
        index += 1
      ) {
        const image =
          pendingImages[index];

        await uploadProductImage(
          token,
          {
            productId:
              savedProduct.id,
            uri: image.uri,
            fileName:
              image.fileName,
            mimeType:
              image.mimeType,
            displayOrder:
              remainingMediaCount +
              index,
            isPrimary:
              image.isPrimary ||
              (
                remainingMediaCount ===
                  0 &&
                index === 0
              ),
            altText:
              savedProduct.name,
          },
        );
      }

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: [
            "admin-products",
          ],
        }),
        queryClient.invalidateQueries({
          queryKey: [
            "admin-product",
            savedProduct.id,
          ],
        }),
        queryClient.invalidateQueries({
          queryKey: [
            "product-variants",
            savedProduct.id,
          ],
        }),
        queryClient.invalidateQueries({
          queryKey: [
            "product-media",
            savedProduct.id,
          ],
        }),
      ]);

      Alert.alert(
        isEditing
          ? "Product updated"
          : "Product created",
        "Product details, images and variants were saved.",
        [
          {
            text: "Done",
            onPress: () => {
              if (isEditing) {
                router.back();
                return;
              }

              router.replace({
                pathname:
                  "/product/[id]",
                params: {
                  id: String(
                    savedProduct.id,
                  ),
                },
              });
            },
          },
        ],
      );
    } catch (requestError) {
      setFormError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to save the product.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  const isLoading =
    isEditing &&
    (
      productQuery.isLoading ||
      variantsQuery.isLoading ||
      mediaQuery.isLoading
    );

  if (isLoading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator
          size="large"
          color={colors.primary}
        />

        <Text style={styles.centerText}>
          Loading product…
        </Text>
      </View>
    );
  }

  if (
    isEditing &&
    (
      productQuery.isError ||
      variantsQuery.isError ||
      mediaQuery.isError
    )
  ) {
    return (
      <View style={styles.center}>
        <MaterialCommunityIcons
          name="alert-circle-outline"
          size={44}
          color={colors.danger}
        />

        <Text style={styles.errorTitle}>
          Product could not be loaded
        </Text>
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
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <MaterialCommunityIcons
            name="arrow-left"
            size={23}
            color={colors.text}
          />
        </Pressable>

        <View style={styles.headerText}>
          <Text style={styles.headerTitle}>
            {isEditing
              ? "Edit Product"
              : "Add Product"}
          </Text>

          <Text
            style={styles.headerSubtitle}
          >
            {productQuery.data
              ?.product_code ??
              "Code generated automatically"}
          </Text>
        </View>
      </View>

      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={
          styles.scrollContent
        }
      >
        <View style={styles.firstRow}>
          <View style={styles.detailsPanel}>
            <Text style={styles.panelTitle}>
              Product Details
            </Text>

            <Text style={styles.label}>
              Name
            </Text>

            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Product name"
              placeholderTextColor={
                colors.textMuted
              }
              style={styles.input}
            />

            <Text style={styles.label}>
              Category
            </Text>

            <Pressable
              onPress={() =>
                setCategoryModalVisible(
                  true,
                )
              }
              style={styles.select}
            >
              <Text
                numberOfLines={2}
                style={[
                  styles.selectText,
                  !selectedCategory &&
                    styles.placeholder,
                ]}
              >
                {selectedCategory
                  ? selectedCategory.name
                  : "Select"}
              </Text>

              <MaterialCommunityIcons
                name="chevron-down"
                size={18}
                color={colors.textMuted}
              />
            </Pressable>

            <Text style={styles.label}>
              Price
            </Text>

            <TextInput
              value={price}
              onChangeText={setPrice}
              keyboardType="decimal-pad"
              placeholder="0"
              placeholderTextColor={
                colors.textMuted
              }
              style={styles.input}
            />

            <Text style={styles.label}>
              Weight
            </Text>

            <TextInput
              value={weight}
              onChangeText={setWeight}
              keyboardType="decimal-pad"
              placeholder="Optional"
              placeholderTextColor={
                colors.textMuted
              }
              style={styles.input}
            />

            <Text style={styles.label}>
              Description
            </Text>

            <TextInput
              value={description}
              onChangeText={
                setDescription
              }
              placeholder="Description"
              placeholderTextColor={
                colors.textMuted
              }
              multiline
              textAlignVertical="top"
              style={[
                styles.input,
                styles.textArea,
              ]}
            />

            <Text style={styles.label}>
              Size information
            </Text>

            <TextInput
              value={sizeChart}
              onChangeText={setSizeChart}
              placeholder="Optional"
              placeholderTextColor={
                colors.textMuted
              }
              multiline
              textAlignVertical="top"
              style={[
                styles.input,
                styles.shortArea,
              ]}
            />

            <View style={styles.switchRow}>
              <Text
                style={styles.switchLabel}
              >
                Has variants
              </Text>

              <Switch
                value={hasVariants}
                disabled={isEditing}
                onValueChange={
                  setHasVariants
                }
                trackColor={{
                  false: colors.border,
                  true:
                    colors.primarySoft,
                }}
                thumbColor={
                  hasVariants
                    ? colors.primary
                    : colors.textMuted
                }
              />
            </View>

            {!hasVariants &&
            !isEditing ? (
              <>
                <Text style={styles.label}>
                  Initial stock
                </Text>

                <TextInput
                  value={initialStock}
                  onChangeText={
                    setInitialStock
                  }
                  keyboardType="number-pad"
                  style={styles.input}
                />

                <Text style={styles.label}>
                  Low-stock warning
                </Text>

                <TextInput
                  value={
                    lowStockThreshold
                  }
                  onChangeText={
                    setLowStockThreshold
                  }
                  keyboardType="number-pad"
                  style={styles.input}
                />
              </>
            ) : null}

            <View style={styles.switchRow}>
              <Text
                style={styles.switchLabel}
              >
                Featured
              </Text>

              <Switch
                value={isFeatured}
                onValueChange={
                  setIsFeatured
                }
                trackColor={{
                  false: colors.border,
                  true:
                    colors.primarySoft,
                }}
                thumbColor={
                  isFeatured
                    ? colors.primary
                    : colors.textMuted
                }
              />
            </View>

            {isEditing ? (
              <View
                style={styles.switchRow}
              >
                <Text
                  style={
                    styles.switchLabel
                  }
                >
                  Active
                </Text>

                <Switch
                  value={isActive}
                  onValueChange={
                    setIsActive
                  }
                  trackColor={{
                    false:
                      colors.border,
                    true:
                      colors.primarySoft,
                  }}
                  thumbColor={
                    isActive
                      ? colors.primary
                      : colors.textMuted
                  }
                />
              </View>
            ) : null}
          </View>

          <View style={styles.imagesPanel}>
            <ProductImageEditor
              disabled={isSaving}
              existingMedia={
                existingMedia
              }
              deletedMediaIds={
                deletedMediaIds
              }
              pendingImages={
                pendingImages
              }
              onDeletedMediaIdsChange={
                setDeletedMediaIds
              }
              onPendingImagesChange={
                setPendingImages
              }
            />
          </View>
        </View>

        <ProductVariantEditor
          enabled={hasVariants}
          disabled={isSaving}
          variants={variants}
          onChange={setVariants}
        />

        {formError ? (
          <View style={styles.errorBox}>
            <MaterialCommunityIcons
              name="alert-circle-outline"
              size={21}
              color={colors.danger}
            />

            <Text style={styles.errorText}>
              {formError}
            </Text>
          </View>
        ) : null}

        <Pressable
          disabled={isSaving}
          onPress={() =>
            void handleSave()
          }
          style={({ pressed }) => [
            styles.saveButton,
            pressed &&
              styles.saveButtonPressed,
            isSaving &&
              styles.buttonDisabled,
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
                size={22}
                color="#FFFFFF"
              />

              <Text
                style={styles.saveText}
              >
                {isEditing
                  ? "Update Product"
                  : "Create Product"}
              </Text>
            </>
          )}
        </Pressable>
      </ScrollView>

      <Modal
        visible={categoryModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() =>
          setCategoryModalVisible(false)
        }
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
              <Text style={styles.modalTitle}>
                Select Category
              </Text>

              <Pressable
                onPress={() =>
                  setCategoryModalVisible(
                    false,
                  )
                }
              >
                <MaterialCommunityIcons
                  name="close"
                  size={25}
                  color={colors.text}
                />
              </Pressable>
            </View>

            <ScrollView>
              {orderedCategories.map(
                (category) => (
                  <Pressable
                    key={category.id}
                    onPress={() => {
                      setCategoryId(
                        category.id,
                      );
                      setCategoryModalVisible(
                        false,
                      );
                    }}
                    style={[
                      styles.categoryOption,
                      category.parent_id ===
                        null &&
                        styles.mainCategory,
                      category.id ===
                        categoryId &&
                        styles.selectedOption,
                    ]}
                  >
                    <Text
                      style={[
                        styles.categoryText,
                        category.parent_id ===
                          null &&
                          styles.mainCategoryText,
                      ]}
                    >
                      {category.displayName}
                    </Text>

                    {category.id ===
                    categoryId ? (
                      <MaterialCommunityIcons
                        name="check"
                        size={20}
                        color={colors.primary}
                      />
                    ) : null}
                  </Pressable>
                ),
              )}
            </ScrollView>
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
    gap: 11,
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  backButton: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
  },
  headerText: {
    flex: 1,
  },
  headerTitle: {
    color: colors.text,
    fontSize: 21,
    fontWeight: "800",
  },
  headerSubtitle: {
    color: colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  scrollContent: {
    padding: 12,
    paddingBottom: 35,
    gap: 13,
  },
  firstRow: {
    flexDirection: "row",
    alignItems: "stretch",
    gap: 9,
  },
  detailsPanel: {
    flex: 1.62,
    minWidth: 0,
    padding: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 17,
    backgroundColor: colors.surface,
  },
  imagesPanel: {
    flex: 1,
    minWidth: 0,
  },
  panelTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "800",
    marginBottom: 13,
  },
  label: {
    color: colors.text,
    fontSize: 10,
    fontWeight: "700",
    marginBottom: 4,
  },
  input: {
    minHeight: 42,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    color: colors.text,
    fontSize: 12,
    backgroundColor: "#FFFFFF",
    marginBottom: 11,
  },
  textArea: {
    minHeight: 92,
    paddingTop: 10,
  },
  shortArea: {
    minHeight: 66,
    paddingTop: 10,
  },
  select: {
    minHeight: 42,
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    marginBottom: 11,
  },
  selectText: {
    flex: 1,
    color: colors.text,
    fontSize: 11,
  },
  placeholder: {
    color: colors.textMuted,
  },
  switchRow: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 6,
  },
  switchLabel: {
    flex: 1,
    color: colors.text,
    fontSize: 11,
    fontWeight: "700",
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    padding: 13,
    borderRadius: 12,
    backgroundColor: "#FEE2E2",
  },
  errorText: {
    flex: 1,
    color: colors.danger,
    fontSize: 12,
    lineHeight: 18,
  },
  saveButton: {
    minHeight: 56,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: 15,
    backgroundColor: colors.primary,
  },
  saveButtonPressed: {
    backgroundColor: colors.primaryDark,
  },
  saveText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },
  buttonDisabled: {
    opacity: 0.55,
  },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
    backgroundColor: colors.background,
  },
  centerText: {
    color: colors.textMuted,
    marginTop: 11,
  },
  errorTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "800",
    marginTop: 11,
  },
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor:
      "rgba(0,0,0,0.44)",
  },
  modalSheet: {
    maxHeight: "78%",
    padding: 16,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: colors.surface,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 12,
  },
  modalTitle: {
    color: colors.text,
    fontSize: 19,
    fontWeight: "800",
  },
  categoryOption: {
    minHeight: 49,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  mainCategory: {
    marginTop: 5,
    borderRadius: 10,
    backgroundColor: colors.primarySoft,
  },
  selectedOption: {
    borderRadius: 10,
    backgroundColor: "#F4EFFF",
  },
  categoryText: {
    flex: 1,
    color: colors.text,
    fontSize: 14,
  },
  mainCategoryText: {
    color: colors.primaryDark,
    fontWeight: "800",
  },
});
