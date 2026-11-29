import {
  MaterialCommunityIcons,
} from "@expo/vector-icons";
import { Image } from "expo-image";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { colors } from "@/constants/theme";
import {
  resolveMediaUrl,
} from "@/lib/api";
import {
  AdminProduct,
} from "@/types/product";

interface AdminProductCardProps {
  product: AdminProduct;
  isUpdating: boolean;
  onEdit: () => void;
  onToggleFeatured: () => void;
}

export function AdminProductCard({
  product,
  isUpdating,
  onEdit,
  onToggleFeatured,
}: AdminProductCardProps) {
  const imageUrl =
    resolveMediaUrl(
      product.thumbnail_url,
    );

  return (
    <View style={styles.card}>
      <View style={styles.thumbnail}>
        {imageUrl ? (
          <Image
            source={imageUrl}
            style={styles.image}
            contentFit="cover"
            transition={150}
          />
        ) : (
          <MaterialCommunityIcons
            name="image-off-outline"
            size={30}
            color={colors.textMuted}
          />
        )}
      </View>

      <View style={styles.content}>
        <View style={styles.headingRow}>
          <Text
            style={styles.name}
            numberOfLines={2}
          >
            {product.name}
          </Text>

          {!product.is_active ? (
            <View style={styles.inactiveBadge}>
              <Text
                style={
                  styles.inactiveBadgeText
                }
              >
                Inactive
              </Text>
            </View>
          ) : null}
        </View>

        <Text style={styles.category}>
          {product.category_name ??
            "Uncategorized"}
        </Text>

        <Text style={styles.price}>
          BDT{" "}
          {Number(
            product.price,
          ).toLocaleString()}
        </Text>

        <View style={styles.bottomRow}>
          <Text
            style={styles.code}
            numberOfLines={1}
          >
            {product.product_code}
          </Text>

          <View style={styles.actions}>
            <Pressable
              onPress={onEdit}
              style={({ pressed }) => [
                styles.editButton,
                pressed &&
                  styles.buttonPressed,
              ]}
            >
              <MaterialCommunityIcons
                name="pencil-outline"
                size={17}
                color={colors.primary}
              />

              <Text style={styles.editText}>
                Edit
              </Text>
            </Pressable>

            <Pressable
              disabled={isUpdating}
              onPress={onToggleFeatured}
              style={({ pressed }) => [
                styles.featureButton,
                product.is_featured &&
                  styles.featureButtonActive,
                pressed &&
                  styles.buttonPressed,
                isUpdating &&
                  styles.buttonDisabled,
              ]}
            >
              {isUpdating ? (
                <ActivityIndicator
                  size="small"
                  color={
                    product.is_featured
                      ? "#FFFFFF"
                      : colors.primary
                  }
                />
              ) : (
                <MaterialCommunityIcons
                  name={
                    product.is_featured
                      ? "star"
                      : "star-outline"
                  }
                  size={17}
                  color={
                    product.is_featured
                      ? "#FFFFFF"
                      : colors.primary
                  }
                />
              )}

              <Text
                style={[
                  styles.featureText,
                  product.is_featured &&
                    styles.featureTextActive,
                ]}
              >
                {product.is_featured
                  ? "Featured"
                  : "Feature"}
              </Text>
            </Pressable>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: "row",
    gap: 13,
    padding: 13,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 18,
    backgroundColor: colors.surface,
  },
  thumbnail: {
    width: 88,
    height: 112,
    flexShrink: 0,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderRadius: 14,
    backgroundColor: colors.primarySoft,
  },
  image: {
    width: "100%",
    height: "100%",
  },
  content: {
    flex: 1,
    minWidth: 0,
  },
  headingRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 6,
  },
  name: {
    flex: 1,
    color: colors.text,
    fontSize: 16,
    fontWeight: "800",
    lineHeight: 21,
  },
  inactiveBadge: {
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 8,
    backgroundColor: "#FEE2E2",
  },
  inactiveBadgeText: {
    color: colors.danger,
    fontSize: 10,
    fontWeight: "800",
  },
  category: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 3,
  },
  price: {
    color: colors.primary,
    fontSize: 15,
    fontWeight: "800",
    marginTop: 5,
  },
  bottomRow: {
    marginTop: "auto",
  },
  code: {
    color: colors.textMuted,
    fontSize: 11,
    fontWeight: "700",
    marginBottom: 7,
  },
  actions: {
    flexDirection: "row",
    gap: 7,
  },
  editButton: {
    minHeight: 34,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingHorizontal: 10,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 10,
  },
  editText: {
    color: colors.primary,
    fontSize: 12,
    fontWeight: "800",
  },
  featureButton: {
    minHeight: 34,
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    paddingHorizontal: 8,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 10,
  },
  featureButtonActive: {
    backgroundColor: colors.primary,
  },
  featureText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: "800",
  },
  featureTextActive: {
    color: "#FFFFFF",
  },
  buttonPressed: {
    opacity: 0.72,
  },
  buttonDisabled: {
    opacity: 0.55,
  },
});
