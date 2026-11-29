import {
  MaterialCommunityIcons,
} from "@expo/vector-icons";
import {
  SafeAreaView as SafeAreaContainer,
} from "react-native-safe-area-context";
import {
  StyleSheet,
  Text,
  View,
} from "react-native";

import { colors } from "@/constants/theme";

type IconName =
  React.ComponentProps<
    typeof MaterialCommunityIcons
  >["name"];

interface ScreenPlaceholderProps {
  title: string;
  description: string;
  icon: IconName;
}

export function ScreenPlaceholder({
  title,
  description,
  icon,
}: ScreenPlaceholderProps) {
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
        <Text style={styles.title}>
          {title}
        </Text>

        <Text style={styles.description}>
          {description}
        </Text>
      </View>

      <View style={styles.placeholder}>
        <MaterialCommunityIcons
          name={icon}
          size={48}
          color={colors.primary}
        />

        <Text style={styles.placeholderText}>
          {title} will be connected to the
          production API in the next step.
        </Text>
      </View>
        </SafeAreaContainer>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    paddingHorizontal: 20,
    paddingTop: 20,
    paddingBottom: 16,
  },
  title: {
    color: colors.text,
    fontSize: 28,
    fontWeight: "800",
  },
  description: {
    color: colors.textMuted,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 4,
  },
  placeholder: {
    flex: 1,
    margin: 20,
    marginTop: 4,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 22,
    padding: 24,
    backgroundColor: colors.surface,
  },
  placeholderText: {
    maxWidth: 280,
    marginTop: 16,
    color: colors.textMuted,
    textAlign: "center",
    fontSize: 14,
    lineHeight: 21,
  },
});
