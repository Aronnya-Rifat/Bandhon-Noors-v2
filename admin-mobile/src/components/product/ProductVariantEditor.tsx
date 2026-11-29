import {
  MaterialCommunityIcons,
} from "@expo/vector-icons";
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { colors } from "@/constants/theme";
import {
  ProductVariantDraft,
} from "@/types/product";

interface ProductVariantEditorProps {
  enabled: boolean;
  disabled?: boolean;
  variants: ProductVariantDraft[];
  onChange: (
    variants: ProductVariantDraft[],
  ) => void;
}

function createEmptyVariant():
  ProductVariantDraft {
  return {
    clientId:
      `${Date.now()}-${Math.random()}`,
    variantCode: "",
    colorTheme: "",
    size: "",
    stockQuantity: "0",
    lowStockThreshold: "5",
    additionalPrice: "",
  };
}

export function ProductVariantEditor({
  enabled,
  disabled = false,
  variants,
  onChange,
}: ProductVariantEditorProps) {
  function addVariant() {
    onChange([
      ...variants,
      createEmptyVariant(),
    ]);
  }

  function updateVariant(
    clientId: string,
    update:
      Partial<ProductVariantDraft>,
  ) {
    onChange(
      variants.map((variant) =>
        variant.clientId === clientId
          ? {
              ...variant,
              ...update,
            }
          : variant,
      ),
    );
  }

  function removeVariant(
    clientId: string,
  ) {
    onChange(
      variants.filter(
        (variant) =>
          variant.clientId !==
          clientId,
      ),
    );
  }

  return (
    <View style={styles.section}>
      <View style={styles.headingRow}>
        <View style={styles.headingText}>
          <Text style={styles.title}>
            Product Variants
          </Text>

          <Text style={styles.description}>
            Add each selectable size,
            colour or product option.
          </Text>
        </View>

        {enabled ? (
          <Pressable
            disabled={disabled}
            onPress={addVariant}
            style={({ pressed }) => [
              styles.addButton,
              pressed &&
                styles.buttonPressed,
              disabled &&
                styles.buttonDisabled,
            ]}
          >
            <MaterialCommunityIcons
              name="plus"
              size={19}
              color="#FFFFFF"
            />

            <Text
              style={
                styles.addButtonText
              }
            >
              Add
            </Text>
          </Pressable>
        ) : null}
      </View>

      {!enabled ? (
        <View style={styles.disabledNotice}>
          <MaterialCommunityIcons
            name="information-outline"
            size={22}
            color={colors.primary}
          />

          <Text
            style={
              styles.disabledNoticeText
            }
          >
            Enable “Product has variants”
            in Product Details to add
            selectable options.
          </Text>
        </View>
      ) : variants.length === 0 ? (
        <View style={styles.empty}>
          <MaterialCommunityIcons
            name="format-list-bulleted"
            size={34}
            color={colors.textMuted}
          />

          <Text style={styles.emptyTitle}>
            No variants added
          </Text>

          <Text style={styles.emptyText}>
            Add one row for every size,
            colour or selectable option.
          </Text>
        </View>
      ) : (
        <View style={styles.variantList}>
          {variants.map(
            (variant, index) => (
              <View
                key={variant.clientId}
                style={styles.variantCard}
              >
                <View
                  style={
                    styles.variantHeader
                  }
                >
                  <View
                    style={
                      styles.variantNumber
                    }
                  >
                    <Text
                      style={
                        styles.variantNumberText
                      }
                    >
                      {index + 1}
                    </Text>
                  </View>

                  <View
                    style={
                      styles.variantTitleGroup
                    }
                  >
                    <Text
                      style={
                        styles.variantTitle
                      }
                    >
                      {variant.size ||
                        variant.colorTheme ||
                        `Variant ${index + 1}`}
                    </Text>

                    {variant.id ? (
                      <Text
                        style={
                          styles.savedLabel
                        }
                      >
                        Existing variant
                      </Text>
                    ) : (
                      <Text
                        style={
                          styles.newLabel
                        }
                      >
                        New variant
                      </Text>
                    )}
                  </View>

                  <Pressable
                    disabled={disabled}
                    onPress={() =>
                      removeVariant(
                        variant.clientId,
                      )
                    }
                    style={
                      styles.removeButton
                    }
                  >
                    <MaterialCommunityIcons
                      name="trash-can-outline"
                      size={20}
                      color={colors.danger}
                    />
                  </Pressable>
                </View>

                <View style={styles.row}>
                  <View style={styles.field}>
                    <Text style={styles.label}>
                      Size
                    </Text>

                    <TextInput
                      value={variant.size}
                      onChangeText={(value) =>
                        updateVariant(
                          variant.clientId,
                          {
                            size: value,
                          },
                        )
                      }
                      editable={!disabled}
                      placeholder="S, M, L"
                      placeholderTextColor={
                        colors.textMuted
                      }
                      style={styles.input}
                    />
                  </View>

                  <View style={styles.field}>
                    <Text style={styles.label}>
                      Colour
                    </Text>

                    <TextInput
                      value={
                        variant.colorTheme
                      }
                      onChangeText={(value) =>
                        updateVariant(
                          variant.clientId,
                          {
                            colorTheme:
                              value,
                          },
                        )
                      }
                      editable={!disabled}
                      placeholder="Optional"
                      placeholderTextColor={
                        colors.textMuted
                      }
                      style={styles.input}
                    />
                  </View>
                </View>

                <Text style={styles.label}>
                  Variant code
                </Text>

                <TextInput
                  value={
                    variant.variantCode
                  }
                  onChangeText={(value) =>
                    updateVariant(
                      variant.clientId,
                      {
                        variantCode:
                          value,
                      },
                    )
                  }
                  editable={!disabled}
                  autoCapitalize="characters"
                  placeholder="Generated automatically if blank"
                  placeholderTextColor={
                    colors.textMuted
                  }
                  style={styles.input}
                />

                <View style={styles.row}>
                  <View style={styles.field}>
                    <Text style={styles.label}>
                      Stock
                    </Text>

                    <TextInput
                      value={
                        variant.stockQuantity
                      }
                      onChangeText={(value) =>
                        updateVariant(
                          variant.clientId,
                          {
                            stockQuantity:
                              value,
                          },
                        )
                      }
                      editable={!disabled}
                      keyboardType="number-pad"
                      style={styles.input}
                    />
                  </View>

                  <View style={styles.field}>
                    <Text style={styles.label}>
                      Low-stock warning
                    </Text>

                    <TextInput
                      value={
                        variant
                          .lowStockThreshold
                      }
                      onChangeText={(value) =>
                        updateVariant(
                          variant.clientId,
                          {
                            lowStockThreshold:
                              value,
                          },
                        )
                      }
                      editable={!disabled}
                      keyboardType="number-pad"
                      style={styles.input}
                    />
                  </View>
                </View>

                <Text style={styles.label}>
                  Additional price
                </Text>

                <TextInput
                  value={
                    variant.additionalPrice
                  }
                  onChangeText={(value) =>
                    updateVariant(
                      variant.clientId,
                      {
                        additionalPrice:
                          value,
                      },
                    )
                  }
                  editable={!disabled}
                  keyboardType="decimal-pad"
                  placeholder="0.00"
                  placeholderTextColor={
                    colors.textMuted
                  }
                  style={[
                    styles.input,
                    styles.lastInput,
                  ]}
                />
              </View>
            ),
          )}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 19,
    backgroundColor: colors.surface,
  },
  headingRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 12,
  },
  headingText: {
    flex: 1,
  },
  title: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "800",
  },
  description: {
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 3,
  },
  addButton: {
    minHeight: 40,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 13,
    borderRadius: 11,
    backgroundColor: colors.primary,
  },
  addButtonText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },
  disabledNotice: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 9,
    padding: 13,
    marginTop: 15,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
  },
  disabledNoticeText: {
    flex: 1,
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 18,
  },
  empty: {
    alignItems: "center",
    paddingVertical: 35,
    marginTop: 15,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.border,
    borderRadius: 14,
    backgroundColor: colors.background,
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "800",
    marginTop: 8,
  },
  emptyText: {
    maxWidth: 250,
    color: colors.textMuted,
    textAlign: "center",
    fontSize: 12,
    lineHeight: 18,
    marginTop: 4,
  },
  variantList: {
    gap: 12,
    marginTop: 15,
  },
  variantCard: {
    padding: 13,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 15,
    backgroundColor: colors.background,
  },
  variantHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginBottom: 13,
  },
  variantNumber: {
    width: 30,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 15,
    backgroundColor: colors.primary,
  },
  variantNumberText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },
  variantTitleGroup: {
    flex: 1,
  },
  variantTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "800",
  },
  savedLabel: {
    color: colors.textMuted,
    fontSize: 10,
    marginTop: 1,
  },
  newLabel: {
    color: colors.primary,
    fontSize: 10,
    fontWeight: "700",
    marginTop: 1,
  },
  removeButton: {
    width: 38,
    height: 38,
    alignItems: "center",
    justifyContent: "center",
  },
  row: {
    flexDirection: "row",
    gap: 9,
  },
  field: {
    flex: 1,
  },
  label: {
    color: colors.text,
    fontSize: 11,
    fontWeight: "700",
    marginBottom: 5,
  },
  input: {
    minHeight: 43,
    paddingHorizontal: 11,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 11,
    color: colors.text,
    fontSize: 13,
    backgroundColor: colors.surface,
    marginBottom: 11,
  },
  lastInput: {
    marginBottom: 0,
  },
  buttonPressed: {
    opacity: 0.72,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
});
