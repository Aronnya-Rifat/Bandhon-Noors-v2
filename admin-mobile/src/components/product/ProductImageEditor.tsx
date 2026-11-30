import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";

import { colors } from "@/constants/theme";
import { resolveMediaUrl } from "@/lib/api";
import { ProductImageDraft, ProductMedia } from "@/types/product";

interface ProductImageEditorProps {
  disabled?: boolean;
  existingMedia: ProductMedia[];
  onSelectExistingPrimary: (mediaId: number) => void;
  onMoveExistingImage: (mediaId: number, direction: -1 | 1) => void;
  deletedMediaIds: number[];
  pendingImages: ProductImageDraft[];
  onDeletedMediaIdsChange: (ids: number[]) => void;
  onPendingImagesChange: (images: ProductImageDraft[]) => void;
}

export function ProductImageEditor({
  disabled = false,
  existingMedia,
  onSelectExistingPrimary,
  onMoveExistingImage,
  deletedMediaIds,
  pendingImages,
  onDeletedMediaIdsChange,
  onPendingImagesChange,
}: ProductImageEditorProps) {
  const visibleExistingMedia = existingMedia.filter(
    (media) => !deletedMediaIds.includes(media.id),
  );

  async function chooseImage() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert(
        "Photo permission required",
        "Allow gallery access to select product images.",
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [4, 5],
      quality: 0.9,
    });

    if (result.canceled) {
      return;
    }

    const asset = result.assets[0];

    const shouldBePrimary =
      visibleExistingMedia.length === 0 && pendingImages.length === 0;

    onPendingImagesChange([
      ...pendingImages,
      {
        clientId: `${Date.now()}-${Math.random()}`,
        uri: asset.uri,
        fileName: asset.fileName ?? `product-${Date.now()}.jpg`,
        mimeType: asset.mimeType ?? "image/jpeg",
        isPrimary: shouldBePrimary,
      },
    ]);
  }

  function removePendingImage(clientId: string) {
    onPendingImagesChange(
      pendingImages.filter((image) => image.clientId !== clientId),
    );
  }

  function makePendingPrimary(clientId: string) {
    onPendingImagesChange(
      pendingImages.map((image) => ({
        ...image,
        isPrimary: image.clientId === clientId,
      })),
    );
  }

  function toggleExistingRemoval(mediaId: number) {
    if (deletedMediaIds.includes(mediaId)) {
      onDeletedMediaIdsChange(deletedMediaIds.filter((id) => id !== mediaId));
      return;
    }

    onDeletedMediaIdsChange([...deletedMediaIds, mediaId]);
  }

  return (
    <View style={styles.section}>
      <View style={styles.header}>
        <Text style={styles.title}>Product Images</Text>

        <Text style={styles.description}>Crop to 4:5</Text>
      </View>

      <Pressable
        disabled={disabled}
        onPress={() => void chooseImage()}
        style={({ pressed }) => [
          styles.addButton,
          pressed && styles.buttonPressed,
          disabled && styles.buttonDisabled,
        ]}
      >
        <MaterialCommunityIcons name="image-plus" size={21} color="#FFFFFF" />

        <Text style={styles.addButtonText}>Add</Text>
      </Pressable>

      {existingMedia.length === 0 && pendingImages.length === 0 ? (
        <View style={styles.empty}>
          <MaterialCommunityIcons
            name="image-outline"
            size={34}
            color={colors.textMuted}
          />

          <Text style={styles.emptyText}>Select images before saving.</Text>
        </View>
      ) : (
        <View style={styles.imageList}>
          {existingMedia.map((media) => {
            const markedForRemoval = deletedMediaIds.includes(media.id);
            const visibleIndex = visibleExistingMedia.findIndex(
              (item) => item.id === media.id,
            );
            const imageUrl = resolveMediaUrl(
              media.thumbnail_url ?? media.file_url,
            );

            return (
              <View
                key={`existing-${media.id}`}
                style={[
                  styles.imageCard,
                  markedForRemoval && styles.removedCard,
                ]}
              >
                {imageUrl ? (
                  <Image
                    source={imageUrl}
                    contentFit="cover"
                    style={styles.image}
                  />
                ) : (
                  <View style={styles.missingImage}>
                    <MaterialCommunityIcons
                      name="image-off-outline"
                      size={25}
                      color={colors.textMuted}
                    />
                  </View>
                )}

                {media.is_primary &&
                !pendingImages.some((image) => image.isPrimary) ? (
                  <View style={styles.primaryBadge}>
                    <MaterialCommunityIcons
                      name="star"
                      size={11}
                      color="#FFFFFF"
                    />

                    <Text style={styles.primaryText}>Primary</Text>
                  </View>
                ) : null}

                <Pressable
                  disabled={disabled}
                  onPress={() => toggleExistingRemoval(media.id)}
                  style={styles.removeButton}
                >
                  <MaterialCommunityIcons
                    name={markedForRemoval ? "undo" : "trash-can-outline"}
                    size={16}
                    color="#FFFFFF"
                  />
                </Pressable>
                {!markedForRemoval ? (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Make this photo primary"
                    disabled={disabled}
                    onPress={() => onSelectExistingPrimary(media.id)}
                    style={{ padding: 8, backgroundColor: colors.primarySoft }}
                  >
                    <Text style={{ color: colors.primary, fontWeight: "700" }}>
                      Make primary
                    </Text>
                  </Pressable>
                ) : null}
                {!markedForRemoval ? (
                  <View
                    style={{
                      flexDirection: "row",
                      flexWrap: "wrap",
                      gap: 8,
                      padding: 8,
                    }}
                  >
                    <Pressable
                      accessibilityRole="button"
                      disabled={disabled || visibleIndex <= 0}
                      onPress={() => onMoveExistingImage(media.id, -1)}
                    >
                      <Text
                        style={{
                          color:
                            visibleIndex <= 0
                              ? colors.textMuted
                              : colors.primary,
                        }}
                      >
                        Earlier
                      </Text>
                    </Pressable>

                    <Pressable
                      accessibilityRole="button"
                      disabled={
                        disabled ||
                        visibleIndex >= visibleExistingMedia.length - 1
                      }
                      onPress={() => onMoveExistingImage(media.id, 1)}
                    >
                      <Text
                        style={{
                          color:
                            visibleIndex >= visibleExistingMedia.length - 1
                              ? colors.textMuted
                              : colors.primary,
                        }}
                      >
                        Later
                      </Text>
                    </Pressable>
                  </View>
                ) : null}
                {markedForRemoval ? (
                  <View style={styles.removedOverlay}>
                    <Text style={styles.removedText}>Remove</Text>
                  </View>
                ) : null}
              </View>
            );
          })}

          {pendingImages.map((image) => (
            <View key={image.clientId} style={styles.imageCard}>
              <Image
                source={image.uri}
                contentFit="cover"
                style={styles.image}
              />

              <View style={styles.pendingBadge}>
                <Text style={styles.pendingText}>New</Text>
              </View>

              <Pressable
                disabled={disabled}
                onPress={() => removePendingImage(image.clientId)}
                style={styles.removeButton}
              >
                <MaterialCommunityIcons
                  name="close"
                  size={17}
                  color="#FFFFFF"
                />
              </Pressable>

              <Pressable
                disabled={disabled}
                onPress={() => makePendingPrimary(image.clientId)}
                style={[
                  styles.primaryControl,
                  image.isPrimary && styles.primaryControlActive,
                ]}
              >
                <MaterialCommunityIcons
                  name={image.isPrimary ? "star" : "star-outline"}
                  size={14}
                  color={image.isPrimary ? "#FFFFFF" : colors.primary}
                />
              </Pressable>
            </View>
          ))}
        </View>
      )}

      <Text style={styles.footerText}>Images upload with the product.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    flex: 1,
    minWidth: 0,
    padding: 11,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 17,
    backgroundColor: colors.surface,
  },
  header: {
    marginBottom: 10,
  },
  title: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "800",
  },
  description: {
    color: colors.textMuted,
    fontSize: 10,
    marginTop: 2,
  },
  addButton: {
    minHeight: 40,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    borderRadius: 11,
    backgroundColor: colors.primary,
  },
  addButtonText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "800",
  },
  empty: {
    minHeight: 150,
    alignItems: "center",
    justifyContent: "center",
    padding: 10,
    marginTop: 10,
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.background,
  },
  emptyText: {
    color: colors.textMuted,
    textAlign: "center",
    fontSize: 10,
    lineHeight: 15,
    marginTop: 7,
  },
  imageList: {
    gap: 9,
    marginTop: 10,
  },
  imageCard: {
    position: "relative",
    aspectRatio: 4 / 5,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
  },
  image: {
    width: "100%",
    height: "100%",
  },
  missingImage: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  removedCard: {
    opacity: 0.58,
  },
  removedOverlay: {
    position: "absolute",
    inset: 0,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(127, 29, 29, 0.58)",
  },
  removedText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "800",
  },
  primaryBadge: {
    position: "absolute",
    left: 5,
    bottom: 5,
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    paddingHorizontal: 5,
    paddingVertical: 3,
    borderRadius: 7,
    backgroundColor: colors.primary,
  },
  primaryText: {
    color: "#FFFFFF",
    fontSize: 8,
    fontWeight: "800",
  },
  pendingBadge: {
    position: "absolute",
    left: 5,
    top: 5,
    paddingHorizontal: 5,
    paddingVertical: 3,
    borderRadius: 7,
    backgroundColor: colors.accent,
  },
  pendingText: {
    color: "#FFFFFF",
    fontSize: 8,
    fontWeight: "800",
  },
  removeButton: {
    position: "absolute",
    top: 5,
    right: 5,
    width: 27,
    height: 27,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    backgroundColor: "rgba(0, 0, 0, 0.66)",
  },
  primaryControl: {
    position: "absolute",
    left: 5,
    bottom: 5,
    width: 27,
    height: 27,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
  },
  primaryControlActive: {
    backgroundColor: colors.primary,
  },
  footerText: {
    color: colors.textMuted,
    textAlign: "center",
    fontSize: 9,
    lineHeight: 13,
    marginTop: 9,
  },
  buttonPressed: {
    opacity: 0.72,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
});
