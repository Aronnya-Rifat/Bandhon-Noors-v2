import {
  MaterialCommunityIcons,
} from "@expo/vector-icons";
import {
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  RefreshControl,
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
  deleteAdminHomepageContent,
  getAdminHomepageContent,
  reorderAdminHomepageContent,
  updateAdminHomepageContent,
  uploadAdminHeroImage,
} from "@/services/homepage-service";
import {
  HomepageContent,
  HomepageImageDraft,
} from "@/types/homepage";
import {
  useMemo,
  useState,
} from "react";

export default function HomepageScreen() {
  const { token } = useAuth();
  const queryClient = useQueryClient();

  const [
    selectedImage,
    setSelectedImage,
  ] =
    useState<HomepageImageDraft | null>(
      null,
    );

  const [
    workingItemId,
    setWorkingItemId,
  ] =
    useState<number | "upload" | null>(
      null,
    );

  const [error, setError] =
    useState<string | null>(null);

  const [message, setMessage] =
    useState<string | null>(null);

  const homepageQuery = useQuery({
    queryKey: [
      "admin-homepage",
    ],
    queryFn: () =>
      getAdminHomepageContent(
        token!,
      ),
    enabled: Boolean(token),
  });

  const heroItems = useMemo(
    () =>
      (
        homepageQuery.data ?? []
      ).filter(
        (item) =>
          item.section_name ===
          "hero",
      ),
    [homepageQuery.data],
  );

  async function chooseImage() {
    if (heroItems.length >= 10) {
      Alert.alert(
        "Ten images already added",
        "Delete an existing hero image before uploading another one.",
      );
      return;
    }

    const permission =
      await ImagePicker
        .requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert(
        "Photo permission required",
        "Allow gallery access to choose a homepage image.",
      );
      return;
    }

    const result =
      await ImagePicker
        .launchImageLibraryAsync({
          mediaTypes: ["images"],
          allowsEditing: true,
          aspect: [8, 5],
          quality: 0.9,
        });

    if (result.canceled) {
      return;
    }

    const asset = result.assets[0];

    if (
      asset.fileSize &&
      asset.fileSize >
        5 * 1024 * 1024
    ) {
      setError(
        "The selected image must be 5 MB or smaller.",
      );
      return;
    }

    setSelectedImage({
      uri: asset.uri,
      fileName:
        asset.fileName ??
        `hero-${Date.now()}.jpg`,
      mimeType:
        asset.mimeType ??
        "image/jpeg",
      fileSize:
        asset.fileSize ?? null,
    });

    setError(null);
    setMessage(null);
  }

  async function uploadImage() {
    if (
      !token ||
      !selectedImage
    ) {
      return;
    }

    try {
      setWorkingItemId("upload");
      setError(null);
      setMessage(null);

      await uploadAdminHeroImage(
        token,
        selectedImage,
      );

      setSelectedImage(null);

      await queryClient.invalidateQueries(
        {
          queryKey: [
            "admin-homepage",
          ],
        },
      );

      setMessage(
        "Hero image uploaded successfully.",
      );
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to upload the hero image.",
      );
    } finally {
      setWorkingItemId(null);
    }
  }

  async function toggleVisibility(
    item: HomepageContent,
  ) {
    if (!token) {
      return;
    }

    try {
      setWorkingItemId(item.id);
      setError(null);
      setMessage(null);

      const updated =
        await updateAdminHomepageContent(
          token,
          item.id,
          {
            is_active:
              !item.is_active,
          },
        );

      queryClient.setQueryData<
        HomepageContent[]
      >(
        ["admin-homepage"],
        (current = []) =>
          current.map(
            (existing) =>
              existing.id ===
              updated.id
                ? updated
                : existing,
          ),
      );
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to change image visibility.",
      );
    } finally {
      setWorkingItemId(null);
    }
  }

  async function moveImage(
    index: number,
    direction: -1 | 1,
  ) {
    if (!token) {
      return;
    }

    const nextIndex =
      index + direction;

    if (
      nextIndex < 0 ||
      nextIndex >=
        heroItems.length
    ) {
      return;
    }

    const reordered = [
      ...heroItems,
    ];

    [
      reordered[index],
      reordered[nextIndex],
    ] = [
      reordered[nextIndex],
      reordered[index],
    ];

    try {
      setWorkingItemId(
        heroItems[index].id,
      );
      setError(null);
      setMessage(null);

      const updated =
        await reorderAdminHomepageContent(
          token,
          reordered.map(
            (item) => item.id,
          ),
        );

      queryClient.setQueryData<
        HomepageContent[]
      >(
        ["admin-homepage"],
        updated,
      );
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to reorder the images.",
      );
    } finally {
      setWorkingItemId(null);
    }
  }

  function requestDelete(
    item: HomepageContent,
  ) {
    Alert.alert(
      "Delete hero image",
      "Delete this image from the homepage and server?",
      [
        {
          text: "Keep Image",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            if (!token) {
              return;
            }

            try {
              setWorkingItemId(
                item.id,
              );
              setError(null);
              setMessage(null);

              await deleteAdminHomepageContent(
                token,
                item.id,
              );

              queryClient.setQueryData<
                HomepageContent[]
              >(
                [
                  "admin-homepage",
                ],
                (current = []) =>
                  current.filter(
                    (existing) =>
                      existing.id !==
                      item.id,
                  ),
              );

              setMessage(
                "Hero image deleted.",
              );
            } catch (
              requestError
            ) {
              setError(
                requestError instanceof
                  Error
                  ? requestError.message
                  : "Unable to delete the image.",
              );
            } finally {
              setWorkingItemId(
                null,
              );
            }
          },
        },
      ],
    );
  }

  function renderHeroImage({
    item,
    index,
  }: {
    item: HomepageContent;
    index: number;
  }) {
    const imageUrl =
      resolveMediaUrl(
        item.image_url,
      );

    const working =
      workingItemId === item.id;

    return (
      <View style={styles.heroCard}>
        <View style={styles.heroImageBox}>
          {imageUrl ? (
            <Image
              source={imageUrl}
              style={styles.heroImage}
              contentFit="cover"
            />
          ) : (
            <MaterialCommunityIcons
              name="image-off-outline"
              size={40}
              color={colors.textMuted}
            />
          )}

          <View
            style={
              styles.positionBadge
            }
          >
            <Text
              style={
                styles.positionText
              }
            >
              {index + 1}
            </Text>
          </View>

          <View
            style={[
              styles.visibleBadge,
              !item.is_active &&
                styles.hiddenBadge,
            ]}
          >
            <Text
              style={[
                styles.visibleText,
                !item.is_active &&
                  styles.hiddenText,
              ]}
            >
              {item.is_active
                ? "VISIBLE"
                : "HIDDEN"}
            </Text>
          </View>
        </View>

        <View style={styles.cardControls}>
          <View>
            <Text
              style={styles.cardTitle}
            >
              Hero image {index + 1}
            </Text>

            <Text
              style={styles.cardSubtitle}
            >
              2560 × 1600 output
            </Text>
          </View>

          {working ? (
            <ActivityIndicator
              color={colors.primary}
            />
          ) : (
            <View
              style={styles.buttonRow}
            >
              <Pressable
                disabled={index === 0}
                onPress={() =>
                  void moveImage(
                    index,
                    -1,
                  )
                }
                style={[
                  styles.iconButton,
                  index === 0 &&
                    styles.disabledButton,
                ]}
              >
                <MaterialCommunityIcons
                  name="arrow-up"
                  size={19}
                  color={colors.text}
                />
              </Pressable>

              <Pressable
                disabled={
                  index ===
                  heroItems.length - 1
                }
                onPress={() =>
                  void moveImage(
                    index,
                    1,
                  )
                }
                style={[
                  styles.iconButton,
                  index ===
                    heroItems.length -
                      1 &&
                    styles.disabledButton,
                ]}
              >
                <MaterialCommunityIcons
                  name="arrow-down"
                  size={19}
                  color={colors.text}
                />
              </Pressable>

              <Pressable
                onPress={() =>
                  void toggleVisibility(
                    item,
                  )
                }
                style={
                  styles.iconButton
                }
              >
                <MaterialCommunityIcons
                  name={
                    item.is_active
                      ? "eye-off-outline"
                      : "eye-outline"
                  }
                  size={19}
                  color={colors.primary}
                />
              </Pressable>

              <Pressable
                onPress={() =>
                  requestDelete(item)
                }
                style={[
                  styles.iconButton,
                  styles.deleteButton,
                ]}
              >
                <MaterialCommunityIcons
                  name="trash-can-outline"
                  size={19}
                  color={colors.danger}
                />
              </Pressable>
            </View>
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
            Homepage
          </Text>

          <Text style={styles.subtitle}>
            Manage the hero slider
          </Text>
        </View>

        <View style={styles.countBox}>
          <Text
            style={styles.countValue}
          >
            {heroItems.length}/10
          </Text>

          <Text
            style={styles.countLabel}
          >
            Images
          </Text>
        </View>
      </View>

      {error ? (
        <View
          style={[
            styles.notice,
            styles.errorNotice,
          ]}
        >
          <Text
            style={styles.errorText}
          >
            {error}
          </Text>

          <Pressable
            onPress={() =>
              setError(null)
            }
          >
            <MaterialCommunityIcons
              name="close"
              size={18}
              color={colors.danger}
            />
          </Pressable>
        </View>
      ) : null}

      {message ? (
        <View
          style={[
            styles.notice,
            styles.successNotice,
          ]}
        >
          <Text
            style={styles.successText}
          >
            {message}
          </Text>

          <Pressable
            onPress={() =>
              setMessage(null)
            }
          >
            <MaterialCommunityIcons
              name="close"
              size={18}
              color={colors.success}
            />
          </Pressable>
        </View>
      ) : null}

      {homepageQuery.isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator
            size="large"
            color={colors.primary}
          />
        </View>
      ) : homepageQuery.isError ? (
        <View style={styles.center}>
          <Text
            style={styles.errorTitle}
          >
            Homepage content could not
            be loaded
          </Text>

          <Pressable
            onPress={() =>
              void homepageQuery.refetch()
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
          data={heroItems}
          keyExtractor={(item) =>
            String(item.id)
          }
          renderItem={renderHeroImage}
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
                homepageQuery.isRefetching
              }
              onRefresh={() =>
                void homepageQuery.refetch()
              }
              colors={[colors.primary]}
            />
          }
          ListHeaderComponent={
            <View style={styles.uploadCard}>
              <View
                style={
                  styles.uploadHeading
                }
              >
                <View>
                  <Text
                    style={
                      styles.uploadTitle
                    }
                  >
                    Upload Hero Image
                  </Text>

                  <Text
                    style={
                      styles.uploadSubtitle
                    }
                  >
                    Crop ratio 8:5,
                    maximum 5 MB
                  </Text>
                </View>

                <MaterialCommunityIcons
                  name="image-plus"
                  size={25}
                  color={colors.primary}
                />
              </View>

              {selectedImage ? (
                <>
                  <Image
                    source={
                      selectedImage.uri
                    }
                    style={
                      styles.previewImage
                    }
                    contentFit="cover"
                  />

                  <View
                    style={
                      styles.uploadActions
                    }
                  >
                    <Pressable
                      disabled={
                        workingItemId ===
                        "upload"
                      }
                      onPress={() =>
                        setSelectedImage(
                          null,
                        )
                      }
                      style={
                        styles.cancelButton
                      }
                    >
                      <Text
                        style={
                          styles.cancelText
                        }
                      >
                        Cancel
                      </Text>
                    </Pressable>

                    <Pressable
                      disabled={
                        workingItemId ===
                        "upload"
                      }
                      onPress={() =>
                        void uploadImage()
                      }
                      style={
                        styles.uploadButton
                      }
                    >
                      {workingItemId ===
                      "upload" ? (
                        <ActivityIndicator
                          color="#FFFFFF"
                        />
                      ) : (
                        <>
                          <MaterialCommunityIcons
                            name="cloud-upload-outline"
                            size={19}
                            color="#FFFFFF"
                          />

                          <Text
                            style={
                              styles.uploadButtonText
                            }
                          >
                            Upload
                          </Text>
                        </>
                      )}
                    </Pressable>
                  </View>
                </>
              ) : (
                <Pressable
                  disabled={
                    heroItems.length >= 10
                  }
                  onPress={() =>
                    void chooseImage()
                  }
                  style={[
                    styles.chooseButton,
                    heroItems.length >=
                      10 &&
                      styles.disabledButton,
                  ]}
                >
                  <MaterialCommunityIcons
                    name="image-outline"
                    size={21}
                    color={colors.primary}
                  />

                  <Text
                    style={
                      styles.chooseText
                    }
                  >
                    {heroItems.length >= 10
                      ? "Delete an image first"
                      : "Choose Image"}
                  </Text>
                </Pressable>
              )}
            </View>
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <MaterialCommunityIcons
                name="image-multiple-outline"
                size={45}
                color={colors.textMuted}
              />

              <Text
                style={styles.emptyTitle}
              >
                No hero images uploaded
              </Text>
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
  countBox: {
    minWidth: 58,
    alignItems: "center",
    padding: 7,
    borderRadius: 12,
    backgroundColor: colors.primary,
  },
  countValue: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "800",
  },
  countLabel: {
    color: colors.onPrimaryMuted,
    fontSize: 8,
  },
  notice: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginHorizontal: 18,
    marginBottom: 8,
    padding: 11,
    borderRadius: 11,
  },
  errorNotice: {
    backgroundColor: "#FEE2E2",
  },
  successNotice: {
    backgroundColor: "#DCFCE7",
  },
  errorText: {
    flex: 1,
    color: colors.danger,
    fontSize: 10,
  },
  successText: {
    flex: 1,
    color: colors.success,
    fontSize: 10,
  },
  listContent: {
    paddingHorizontal: 18,
    paddingBottom: 28,
  },
  separator: {
    height: 12,
  },
  uploadCard: {
    padding: 14,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 17,
    backgroundColor: colors.surface,
  },
  uploadHeading: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 13,
  },
  uploadTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "800",
  },
  uploadSubtitle: {
    color: colors.textMuted,
    fontSize: 9,
    marginTop: 3,
  },
  chooseButton: {
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
  },
  chooseText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: "800",
  },
  previewImage: {
    width: "100%",
    aspectRatio: 8 / 5,
    borderRadius: 13,
    backgroundColor: colors.primarySoft,
  },
  uploadActions: {
    flexDirection: "row",
    gap: 9,
    marginTop: 12,
  },
  cancelButton: {
    flex: 1,
    minHeight: 43,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 11,
  },
  cancelText: {
    color: colors.text,
    fontSize: 11,
    fontWeight: "800",
  },
  uploadButton: {
    flex: 1,
    minHeight: 43,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    borderRadius: 11,
    backgroundColor: colors.primary,
  },
  uploadButtonText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "800",
  },
  heroCard: {
    overflow: "hidden",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 17,
    backgroundColor: colors.surface,
  },
  heroImageBox: {
    width: "100%",
    aspectRatio: 8 / 5,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.primarySoft,
  },
  heroImage: {
    width: "100%",
    height: "100%",
  },
  positionBadge: {
    position: "absolute",
    top: 10,
    left: 10,
    width: 29,
    height: 29,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 15,
    backgroundColor: colors.primary,
  },
  positionText: {
    color: "#FFFFFF",
    fontSize: 11,
    fontWeight: "900",
  },
  visibleBadge: {
    position: "absolute",
    top: 10,
    right: 10,
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: "#DCFCE7",
  },
  hiddenBadge: {
    backgroundColor: "#FEE2E2",
  },
  visibleText: {
    color: colors.success,
    fontSize: 7,
    fontWeight: "900",
  },
  hiddenText: {
    color: colors.danger,
  },
  cardControls: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
    padding: 13,
  },
  cardTitle: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "800",
  },
  cardSubtitle: {
    color: colors.textMuted,
    fontSize: 8,
    marginTop: 2,
  },
  buttonRow: {
    flexDirection: "row",
    gap: 6,
  },
  iconButton: {
    width: 35,
    height: 35,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    backgroundColor: colors.surface,
  },
  deleteButton: {
    borderColor: "#FECACA",
    backgroundColor: "#FFF1F2",
  },
  disabledButton: {
    opacity: 0.35,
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
    paddingVertical: 55,
  },
  emptyTitle: {
    color: colors.text,
    fontWeight: "800",
    marginTop: 10,
  },
});
