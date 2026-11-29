import {
  MaterialCommunityIcons,
} from "@expo/vector-icons";
import {
  useState,
} from "react";
import {
  ActivityIndicator,
  Modal,
  Pressable,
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
  updateAdminOrderShipment,
} from "@/services/order-service";
import {
  AdminOrder,
} from "@/types/order";

interface AdminShipmentEditorProps {
  token: string;
  order: AdminOrder;
  onUpdated: (
    order: AdminOrder,
  ) => void;
}

export default function AdminShipmentEditor({
  token,
  order,
  onUpdated,
}: AdminShipmentEditorProps) {
  const [open, setOpen] =
    useState(false);

  const [
    courierName,
    setCourierName,
  ] = useState(
    order.courier_name ?? "",
  );

  const [
    trackingNumber,
    setTrackingNumber,
  ] = useState(
    order.tracking_number ?? "",
  );

  const [error, setError] =
    useState<string | null>(null);

  const [isSaving, setIsSaving] =
    useState(false);

  function openEditor() {
    setCourierName(
      order.courier_name ?? "",
    );

    setTrackingNumber(
      order.tracking_number ?? "",
    );

    setError(null);
    setOpen(true);
  }

  function closeEditor() {
    if (isSaving) {
      return;
    }

    setOpen(false);
    setError(null);
  }

  async function saveShipment() {
    const cleanCourier =
      courierName.trim();

    const cleanTracking =
      trackingNumber.trim();

    if (
      !cleanCourier &&
      cleanTracking
    ) {
      setError(
        "Enter the courier name for this tracking number.",
      );
      return;
    }

    if (
      cleanCourier &&
      !cleanTracking
    ) {
      setError(
        "Enter the tracking number for this courier.",
      );
      return;
    }

    try {
      setIsSaving(true);
      setError(null);

      const updated =
        await updateAdminOrderShipment(
          token,
          order.id,
          {
            courier_name:
              cleanCourier,
            tracking_number:
              cleanTracking,
          },
        );

      onUpdated({
        ...order,
        ...updated,
        customer_name:
          order.customer_name,
        customer_email:
          order.customer_email,
      });

      setOpen(false);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to update shipment.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  const hasShipment =
    Boolean(order.courier_name) ||
    Boolean(order.tracking_number);

  return (
    <>
      <Pressable
        onPress={openEditor}
        style={
          styles.openButton
        }
      >
        <MaterialCommunityIcons
          name="truck-delivery-outline"
          size={18}
          color={colors.primary}
        />

        <Text
          style={
            styles.openButtonText
          }
        >
          {hasShipment
            ? "Edit Shipment"
            : "Add Shipment"}
        </Text>
      </Pressable>

      <Modal
        visible={open}
        transparent
        animationType="slide"
        onRequestClose={() => {
          closeEditor();
        }}
      >
        <View
          style={styles.overlay}
        >
          <SafeAreaContainer
            style={styles.sheet}
            edges={[
              "bottom",
              "left",
              "right",
            ]}
          >
            <View
              style={styles.header}
            >
              <View
                style={{ flex: 1 }}
              >
                <Text
                  style={
                    styles.title
                  }
                >
                  Shipment Details
                </Text>

                <Text
                  style={
                    styles.subtitle
                  }
                >
                  Order #{order.id}
                </Text>
              </View>

              <Pressable
                disabled={isSaving}
                onPress={closeEditor}
                style={
                  styles.closeButton
                }
              >
                <MaterialCommunityIcons
                  name="close"
                  size={23}
                  color={colors.text}
                />
              </Pressable>
            </View>

            <View
              style={styles.notice}
            >
              <MaterialCommunityIcons
                name="information-outline"
                size={19}
                color={
                  colors.primary
                }
              />

              <Text
                style={
                  styles.noticeText
                }
              >
                Enter both fields, or
                leave both empty to
                remove the shipment
                information.
              </Text>
            </View>

            <Text
              style={styles.label}
            >
              Courier name
            </Text>

            <TextInput
              value={courierName}
              onChangeText={
                setCourierName
              }
              editable={!isSaving}
              placeholder="Example: Pathao Courier"
              placeholderTextColor={
                colors.textMuted
              }
              autoCapitalize="words"
              style={styles.input}
            />

            <Text
              style={styles.label}
            >
              Tracking number
            </Text>

            <TextInput
              value={trackingNumber}
              onChangeText={
                setTrackingNumber
              }
              editable={!isSaving}
              placeholder="Enter tracking number"
              placeholderTextColor={
                colors.textMuted
              }
              autoCapitalize="characters"
              style={styles.input}
            />

            {error ? (
              <View
                style={
                  styles.errorBox
                }
              >
                <MaterialCommunityIcons
                  name="alert-circle-outline"
                  size={18}
                  color={
                    colors.danger
                  }
                />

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
                void saveShipment()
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
                    size={20}
                    color="#FFFFFF"
                  />

                  <Text
                    style={
                      styles.saveButtonText
                    }
                  >
                    Save Shipment
                  </Text>
                </>
              )}
            </Pressable>
          </SafeAreaContainer>
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  openButton: {
    minHeight: 41,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 10,
    borderWidth: 1,
    borderColor: colors.primary,
    borderRadius: 11,
    backgroundColor: colors.primarySoft,
  },
  openButtonText: {
    color: colors.primary,
    fontSize: 11,
    fontWeight: "800",
  },
  overlay: {
    flex: 1,
    justifyContent: "flex-end",
    backgroundColor:
      "rgba(0,0,0,0.46)",
  },
  sheet: {
    padding: 18,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    backgroundColor: colors.surface,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 17,
  },
  title: {
    color: colors.text,
    fontSize: 20,
    fontWeight: "800",
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  closeButton: {
    width: 39,
    height: 39,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
  },
  notice: {
    flexDirection: "row",
    gap: 8,
    padding: 11,
    marginBottom: 16,
    borderRadius: 11,
    backgroundColor: colors.primarySoft,
  },
  noticeText: {
    flex: 1,
    color: colors.primaryDark,
    fontSize: 10,
    lineHeight: 15,
  },
  label: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "700",
    marginBottom: 6,
  },
  input: {
    minHeight: 49,
    paddingHorizontal: 13,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    color: colors.text,
    fontSize: 14,
  },
  errorBox: {
    flexDirection: "row",
    gap: 7,
    padding: 11,
    marginBottom: 14,
    borderRadius: 11,
    backgroundColor: "#FEE2E2",
  },
  errorText: {
    flex: 1,
    color: colors.danger,
    fontSize: 11,
    lineHeight: 16,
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
  saveButtonText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "800",
  },
  disabledButton: {
    opacity: 0.5,
  },
});
