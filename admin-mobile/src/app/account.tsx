import { MaterialCommunityIcons } from "@expo/vector-icons";
import { Redirect, router, type Href } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView as SafeAreaContainer } from "react-native-safe-area-context";

import { colors } from "@/constants/theme";
import { useAuth } from "@/providers/AuthProvider";

export default function AccountScreen() {
  const { user, token, isLoading, signOut } = useAuth();
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (isLoading) {
    return <ActivityIndicator style={styles.loading} color={colors.primary} />;
  }

  if (!token || !user) {
    return <Redirect href="/(auth)/login" />;
  }

  async function handleSignOut() {
    setSigningOut(true);
    setError(null);

    try {
      await signOut();
      router.replace("/(auth)/login");
    } catch {
      setError("Could not sign out. Please try again.");
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <SafeAreaContainer style={styles.screen}>
      <View style={styles.header}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          style={styles.back}
          onPress={() => {
            if (router.canGoBack()) router.back();
            else router.replace("/");
          }}
        >
          <MaterialCommunityIcons name="arrow-left" size={24} color={colors.primary} />
        </Pressable>
        <Text style={styles.title}>Account</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.name}>{user.name}</Text>
        <Text style={styles.detail}>{user.email}</Text>
        {user.phone ? <Text style={styles.detail}>{user.phone}</Text> : null}
        <Text style={styles.role}>
          {user.role === "SUPER_ADMIN" ? "Super administrator" : "Administrator"}
        </Text>
      </View>

      {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
      <Pressable
        accessibilityRole="button"
        disabled={signingOut}
        onPress={() => router.push("/change-password" as Href)}
        style={styles.changePassword}
      >
        <Text style={styles.changePasswordText}>Change password</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        disabled={signingOut}
        onPress={() => void handleSignOut()}
        style={styles.signOut}
      >
        {signingOut ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.signOutText}>Sign out</Text>
        )}
      </Pressable>
    </SafeAreaContainer>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1 },
  screen: { flex: 1, padding: 18, backgroundColor: colors.background },
  header: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 16 },
  back: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 12,
    backgroundColor: colors.primarySoft,
  },
  title: { color: colors.text, fontSize: 24, fontWeight: "800" },
  card: {
    padding: 16,
    gap: 6,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 16,
    backgroundColor: colors.surface,
  },
  name: { color: colors.text, fontSize: 18, fontWeight: "800" },
  detail: { color: colors.textMuted, fontSize: 14 },
  role: { color: colors.primary, fontSize: 14, fontWeight: "700" },
  error: { color: colors.danger, marginTop: 12 },
  changePassword: {
  minHeight: 48,
  alignItems: "center",
  justifyContent: "center",
  marginTop: 16,
  borderRadius: 12,
  backgroundColor: colors.primarySoft,
},
changePasswordText: {
  color: colors.primary,
  fontWeight: "800",
},
  signOut: {
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 16,
    borderRadius: 12,
    backgroundColor: colors.primary,
  },
  signOutText: { color: "#FFFFFF", fontWeight: "800" },
});
