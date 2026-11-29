import {
  MaterialCommunityIcons,
} from "@expo/vector-icons";
import {
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import {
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

import { colors } from "@/constants/theme";
import {
  resolveMediaUrl,
} from "@/lib/api";
import {
  createSlug,
} from "@/lib/slug";
import { useAuth } from "@/providers/AuthProvider";
import {
  createCategory,
  deactivateCategory,
  getCategories,
  updateCategory,
  uploadCategoryImage,
} from "@/services/category-service";
import {
  Category,
  CategoryImageDraft,
} from "@/types/category";

export default function CategoriesScreen() {
  const { token } = useAuth();
  const queryClient = useQueryClient();

  const [
    editorVisible,
    setEditorVisible,
  ] = useState(false);

  const [
    editingCategory,
    setEditingCategory,
  ] = useState<Category | null>(null);

  const [name, setName] =
    useState("");

  const [slug, setSlug] =
    useState("");

  const [description, setDescription] =
    useState("");

  const [parentId, setParentId] =
    useState<number | null>(null);

  const [isActive, setIsActive] =
    useState(true);

  const [selectedImage, setSelectedImage] =
    useState<CategoryImageDraft | null>(
      null,
    );

  const [isSaving, setIsSaving] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const categoriesQuery = useQuery({
    queryKey: ["categories"],
    queryFn: getCategories,
  });

  const categories = useMemo(
    () =>
      categoriesQuery.data ?? [],
    [categoriesQuery.data],
  );

  const mainCategories =
    useMemo(
      () =>
        categories
          .filter(
            (category) =>
              category.parent_id ===
              null,
          )
          .sort(
            (first, second) =>
              first.id - second.id,
          ),
      [categories],
    );

  function closeEditor() {
    setEditorVisible(false);
    setEditingCategory(null);
    setSelectedImage(null);
    setError(null);
  }

  function openCreateEditor() {
    setEditingCategory(null);
    setName("");
    setSlug("");
    setDescription("");
    setParentId(null);
    setIsActive(true);
    setSelectedImage(null);
    setError(null);
    setEditorVisible(true);
  }

  function openEditEditor(
    category: Category,
  ) {
    setEditingCategory(category);
    setName(category.name);
    setSlug(category.slug);
    setDescription(
      category.description ?? "",
    );
    setParentId(
      category.parent_id,
    );
    setIsActive(
      category.is_active,
    );
    setSelectedImage(null);
    setError(null);
    setEditorVisible(true);
  }

  function handleNameChange(
    value: string,
  ) {
    const previousAutomaticSlug =
      createSlug(name);

    setName(value);

    if (
      !slug ||
      slug === previousAutomaticSlug
    ) {
      setSlug(createSlug(value));
    }
  }

  async function chooseImage() {
    const permission =
      await ImagePicker
        .requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert(
        "Photo permission required",
        "Allow gallery access to select a category image.",
      );
      return;
    }

    const result =
      await ImagePicker
        .launchImageLibraryAsync({
          mediaTypes: ["images"],
          allowsEditing: true,
          aspect: [1, 1],
          quality: 0.9,
        });

    if (result.canceled) {
      return;
    }

    const asset = result.assets[0];

    setSelectedImage({
      uri: asset.uri,
      fileName:
        asset.fileName ??
        `category-${Date.now()}.jpg`,
      mimeType:
        asset.mimeType ??
        "image/jpeg",
    });
  }

  async function saveCategory() {
    if (!token) {
      return;
    }

    const cleanName = name.trim();
    const cleanSlug =
      createSlug(slug);

    if (cleanName.length < 2) {
      setError(
        "Enter a valid category name.",
      );
      return;
    }

    if (!cleanSlug) {
      setError(
        "Enter a valid category slug.",
      );
      return;
    }

    try {
      setIsSaving(true);
      setError(null);

      const savedCategory =
        editingCategory
          ? await updateCategory(
              token,
              editingCategory.id,
              {
                name: cleanName,
                slug: cleanSlug,
                description:
                  description.trim(),
                parent_id:
                  parentId ?? 0,
                is_active:
                  isActive,
              },
            )
          : await createCategory(
              token,
              {
                name: cleanName,
                slug: cleanSlug,
                description:
                  description.trim() ||
                  null,
                parent_id:
                  parentId,
              },
            );

      if (selectedImage) {
        await uploadCategoryImage(
          token,
          savedCategory.id,
          selectedImage,
        );
      }

      await queryClient.invalidateQueries({
        queryKey: ["categories"],
      });

      closeEditor();
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to save category.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  function confirmDeactivate(
    category: Category,
  ) {
    if (!token) {
      return;
    }

    Alert.alert(
      "Deactivate category?",
      `${category.name} will be hidden from customers.`,
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Deactivate",
          style: "destructive",
          onPress: async () => {
            try {
              await deactivateCategory(
                token,
                category.id,
              );

              await queryClient
                .invalidateQueries({
                  queryKey: [
                    "categories",
                  ],
                });
            } catch (
              requestError
            ) {
              Alert.alert(
                "Unable to update category",
                requestError instanceof
                  Error
                  ? requestError.message
                  : "Please try again.",
              );
            }
          },
        },
      ],
    );
  }

  async function reactivateCategory(
    category: Category,
  ) {
    if (!token) {
      return;
    }

    try {
      await updateCategory(
        token,
        category.id,
        {
          is_active: true,
        },
      );

      await queryClient.invalidateQueries({
        queryKey: ["categories"],
      });
    } catch (requestError) {
      Alert.alert(
        "Unable to update category",
        requestError instanceof Error
          ? requestError.message
          : "Please try again.",
      );
    }
  }

  function renderCategoryCard(
    category: Category,
    isChild: boolean,
  ) {
    const imageUrl =
      resolveMediaUrl(
        category.image_url,
      );

    return (
      <View
        key={category.id}
        style={[
          styles.categoryCard,
          isChild &&
            styles.childCategoryCard,
          !category.is_active &&
            styles.inactiveCard,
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
              name={
                isChild
                  ? "tag-outline"
                  : "shape-outline"
              }
              size={28}
              color={colors.primary}
            />
          )}
        </View>

        <View style={styles.cardContent}>
          <View style={styles.cardTitleRow}>
            <Text
              style={styles.categoryName}
              numberOfLines={1}
            >
              {category.name}
            </Text>

            {!category.is_active ? (
              <Text
                style={
                  styles.inactiveLabel
                }
              >
                Inactive
              </Text>
            ) : null}
          </View>

          <Text
            style={styles.slug}
            numberOfLines={1}
          >
            /{category.slug}
          </Text>

          <Text style={styles.categoryId}>
            ID {category.id}
            {isChild
              ? " · Subcategory"
              : " · Main category"}
          </Text>
        </View>

        <View style={styles.cardActions}>
          <Pressable
            onPress={() =>
              openEditEditor(
                category,
              )
            }
            style={styles.iconButton}
          >
            <MaterialCommunityIcons
              name="pencil-outline"
              size={20}
              color={colors.primary}
            />
          </Pressable>

          <Pressable
            onPress={() =>
              category.is_active
                ? confirmDeactivate(
                    category,
                  )
                : void reactivateCategory(
                    category,
                  )
            }
            style={styles.iconButton}
          >
            <MaterialCommunityIcons
              name={
                category.is_active
                  ? "eye-off-outline"
                  : "eye-outline"
              }
              size={20}
              color={
                category.is_active
                  ? colors.danger
                  : colors.success
              }
            />
          </Pressable>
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
            Categories
          </Text>

          <Text style={styles.subtitle}>
            {categories.length} categories
          </Text>
        </View>

        <Pressable
          onPress={openCreateEditor}
          style={styles.addButton}
        >
          <MaterialCommunityIcons
            name="plus"
            size={22}
            color="#FFFFFF"
          />

          <Text style={styles.addText}>
            Add
          </Text>
        </Pressable>
      </View>

      {categoriesQuery.isLoading ? (
        <View style={styles.center}>
          <ActivityIndicator
            size="large"
            color={colors.primary}
          />
        </View>
      ) : categoriesQuery.isError ? (
        <View style={styles.center}>
          <MaterialCommunityIcons
            name="alert-circle-outline"
            size={42}
            color={colors.danger}
          />

          <Text style={styles.errorTitle}>
            Categories could not be loaded
          </Text>

          <Pressable
            onPress={() =>
              void categoriesQuery.refetch()
            }
            style={styles.retryButton}
          >
            <Text style={styles.retryText}>
              Try again
            </Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={
            styles.listContent
          }
        >
          {mainCategories.map(
            (mainCategory) => {
              const children =
                categories
                  .filter(
                    (category) =>
                      category.parent_id ===
                      mainCategory.id,
                  )
                  .sort(
                    (first, second) =>
                      first.id -
                      second.id,
                  );

              return (
                <View
                  key={mainCategory.id}
                  style={styles.group}
                >
                  {renderCategoryCard(
                    mainCategory,
                    false,
                  )}

                  {children.length > 0 ? (
                    <View
                      style={
                        styles.children
                      }
                    >
                      {children.map(
                        (child) =>
                          renderCategoryCard(
                            child,
                            true,
                          ),
                      )}
                    </View>
                  ) : null}
                </View>
              );
            },
          )}
        </ScrollView>
      )}

      <Modal
        visible={editorVisible}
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
              <View>
                <Text style={styles.modalTitle}>
                  {editingCategory
                    ? "Edit Category"
                    : "Add Category"}
                </Text>

                <Text style={styles.modalSubtitle}>
                  Category details and image
                </Text>
              </View>

              <Pressable
                disabled={isSaving}
                onPress={closeEditor}
                style={styles.closeButton}
              >
                <MaterialCommunityIcons
                  name="close"
                  size={24}
                  color={colors.text}
                />
              </Pressable>
            </View>

            <ScrollView
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={
                styles.formContent
              }
            >
              <Pressable
                disabled={isSaving}
                onPress={() =>
                  void chooseImage()
                }
                style={styles.imageSelector}
              >
                {selectedImage ? (
                  <Image
                    source={
                      selectedImage.uri
                    }
                    style={
                      styles.editorImage
                    }
                    contentFit="cover"
                  />
                ) : editingCategory
                    ?.image_url ? (
                  <Image
                    source={resolveMediaUrl(
                      editingCategory
                        .image_url,
                    )}
                    style={
                      styles.editorImage
                    }
                    contentFit="cover"
                  />
                ) : (
                  <>
                    <MaterialCommunityIcons
                      name="image-plus"
                      size={36}
                      color={colors.primary}
                    />

                    <Text
                      style={
                        styles.imageSelectorText
                      }
                    >
                      Select category image
                    </Text>
                  </>
                )}

                <View
                  style={
                    styles.imageEditBadge
                  }
                >
                  <MaterialCommunityIcons
                    name="camera"
                    size={17}
                    color="#FFFFFF"
                  />
                </View>
              </Pressable>

              <Text style={styles.label}>
                Name
              </Text>

              <TextInput
                value={name}
                onChangeText={
                  handleNameChange
                }
                editable={!isSaving}
                placeholder="Category name"
                placeholderTextColor={
                  colors.textMuted
                }
                style={styles.input}
              />

              <Text style={styles.label}>
                Public URL slug
              </Text>

              <TextInput
                value={slug}
                onChangeText={setSlug}
                editable={!isSaving}
                autoCapitalize="none"
                autoCorrect={false}
                placeholder="category-name"
                placeholderTextColor={
                  colors.textMuted
                }
                style={styles.input}
              />

              <Text style={styles.label}>
                Parent category
              </Text>

              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={
                  false
                }
                contentContainerStyle={
                  styles.parentOptions
                }
              >
                <Pressable
                  onPress={() =>
                    setParentId(null)
                  }
                  style={[
                    styles.parentOption,
                    parentId === null &&
                      styles.parentSelected,
                  ]}
                >
                  <Text
                    style={[
                      styles.parentText,
                      parentId === null &&
                        styles.parentSelectedText,
                    ]}
                  >
                    Main category
                  </Text>
                </Pressable>

                {mainCategories
                  .filter(
                    (category) =>
                      category.id !==
                      editingCategory?.id,
                  )
                  .map((category) => (
                    <Pressable
                      key={category.id}
                      onPress={() =>
                        setParentId(
                          category.id,
                        )
                      }
                      style={[
                        styles.parentOption,
                        parentId ===
                          category.id &&
                          styles.parentSelected,
                      ]}
                    >
                      <Text
                        style={[
                          styles.parentText,
                          parentId ===
                            category.id &&
                            styles.parentSelectedText,
                        ]}
                      >
                        {category.name}
                      </Text>
                    </Pressable>
                  ))}
              </ScrollView>

              <Text style={styles.label}>
                Description
              </Text>

              <TextInput
                value={description}
                onChangeText={
                  setDescription
                }
                editable={!isSaving}
                multiline
                textAlignVertical="top"
                placeholder="Optional description"
                placeholderTextColor={
                  colors.textMuted
                }
                style={[
                  styles.input,
                  styles.textArea,
                ]}
              />

              {editingCategory ? (
                <View
                  style={styles.switchRow}
                >
                  <View style={{ flex: 1 }}>
                    <Text
                      style={
                        styles.switchTitle
                      }
                    >
                      Active category
                    </Text>

                    <Text
                      style={
                        styles.switchHelp
                      }
                    >
                      Inactive categories are
                      hidden from customers.
                    </Text>
                  </View>

                  <Switch
                    value={isActive}
                    disabled={isSaving}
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

              {error ? (
                <View style={styles.errorBox}>
                  <Text
                    style={
                      styles.errorText
                    }
                  >
                    {error}
                  </Text>
                </View>
              ) : null}

              <Pressable
                disabled={isSaving}
                onPress={() =>
                  void saveCategory()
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
                      {editingCategory
                        ? "Update Category"
                        : "Create Category"}
                    </Text>
                  </>
                )}
              </Pressable>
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
  addButton: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 15,
    borderRadius: 13,
    backgroundColor: colors.primary,
  },
  addText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 28,
    gap: 14,
  },
  group: {
    gap: 8,
  },
  children: {
    gap: 8,
    paddingLeft: 17,
    borderLeftWidth: 2,
    borderLeftColor: colors.primarySoft,
  },
  categoryCard: {
    minHeight: 82,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 11,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 17,
    backgroundColor: colors.surface,
  },
  childCategoryCard: {
    minHeight: 74,
    backgroundColor: "#FCFBFF",
  },
  inactiveCard: {
    opacity: 0.62,
  },
  thumbnail: {
    width: 58,
    height: 58,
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
  cardTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  categoryName: {
    flexShrink: 1,
    color: colors.text,
    fontSize: 15,
    fontWeight: "800",
  },
  inactiveLabel: {
    color: colors.danger,
    fontSize: 9,
    fontWeight: "800",
  },
  slug: {
    color: colors.primary,
    fontSize: 11,
    marginTop: 3,
  },
  categoryId: {
    color: colors.textMuted,
    fontSize: 10,
    marginTop: 3,
  },
  cardActions: {
    flexDirection: "row",
    gap: 3,
  },
  iconButton: {
    width: 37,
    height: 37,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 11,
    backgroundColor: colors.primarySoft,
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
  modalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor:
      "rgba(0,0,0,0.44)",
  },
  modalSheet: {
    maxHeight: "92%",
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    backgroundColor: colors.surface,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 18,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  modalTitle: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "800",
  },
  modalSubtitle: {
    color: colors.textMuted,
    fontSize: 12,
    marginTop: 2,
  },
  closeButton: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  formContent: {
    padding: 18,
    paddingBottom: 32,
  },
  imageSelector: {
    width: 116,
    height: 116,
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    borderWidth: 1,
    borderStyle: "dashed",
    borderColor: colors.primary,
    borderRadius: 22,
    marginBottom: 20,
    backgroundColor: colors.primarySoft,
  },
  editorImage: {
    width: "100%",
    height: "100%",
  },
  imageSelectorText: {
    color: colors.primary,
    textAlign: "center",
    fontSize: 10,
    fontWeight: "700",
    marginTop: 6,
  },
  imageEditBadge: {
    position: "absolute",
    right: 6,
    bottom: 6,
    width: 30,
    height: 30,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 15,
    backgroundColor: colors.primary,
  },
  label: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 7,
  },
  input: {
    minHeight: 49,
    paddingHorizontal: 13,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    color: colors.text,
    fontSize: 14,
    marginBottom: 15,
  },
  textArea: {
    minHeight: 100,
    paddingTop: 12,
  },
  parentOptions: {
    gap: 8,
    paddingBottom: 17,
  },
  parentOption: {
    paddingHorizontal: 13,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
  },
  parentSelected: {
    borderColor: colors.primary,
    backgroundColor: colors.primarySoft,
  },
  parentText: {
    color: colors.textMuted,
    fontSize: 12,
    fontWeight: "700",
  },
  parentSelectedText: {
    color: colors.primary,
  },
  switchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 13,
    marginBottom: 15,
    borderRadius: 12,
    backgroundColor: colors.background,
  },
  switchTitle: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "800",
  },
  switchHelp: {
    color: colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  errorBox: {
    padding: 12,
    marginBottom: 15,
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
