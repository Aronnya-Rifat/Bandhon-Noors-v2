import {
  Redirect,
} from "expo-router";
import {
  ActivityIndicator,
  StyleSheet,
  View,
} from "react-native";

import { colors } from "@/constants/theme";
import { useAuth } from "@/providers/AuthProvider";

export default function IndexScreen() {
  const {
    token,
    isLoading,
  } = useAuth();

  if (isLoading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator
          size="large"
          color={colors.primary}
        />
      </View>
    );
  }

  return (
    <Redirect
      href={
        token
          ? "/(tabs)"
          : "/(auth)/login"
      }
    />
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.background,
  },
});
