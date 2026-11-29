import { Redirect, router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Button, ScrollView, StyleSheet, Text, TextInput } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors } from "@/constants/theme";
import { apiRequest } from "@/lib/api";
import { useAuth } from "@/providers/AuthProvider";

export default function ChangePasswordScreen() {
  const { token, user, isLoading, signOut } = useAuth();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [passwordSaved, setPasswordSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (isLoading) return <ActivityIndicator color={colors.primary} />;
  if (!token || !user) return <Redirect href="/(auth)/login" />;

  const canSave =
    currentPassword.length > 0 &&
    newPassword.length >= 12 &&
    newPassword !== currentPassword &&
    newPassword === confirmation;

  async function submit() {
    if (!token || busy || (!passwordSaved && !canSave)) return;

    setBusy(true);
    setError("");

    try {
      if (!passwordSaved) {
        await apiRequest("/me/password", {
          method: "POST",
          token,
          body: JSON.stringify({
            current_password: currentPassword,
            new_password: newPassword,
          }),
        });

        setPasswordSaved(true);
        setCurrentPassword("");
        setNewPassword("");
        setConfirmation("");
      }

      await signOut();
      router.replace("/(auth)/login");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Unable to complete the request. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.screen}>
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>Change password</Text>
        {passwordSaved ? (
          <Text style={styles.text}>Password changed. Sign in again with your new password.</Text>
        ) : (
          <>
            <Text style={styles.text}>
              {user.must_change_password
  ? "Enter your temporary password and choose a new password with at least 12 characters."
  : "Enter your current password and choose a new password with at least 12 characters."}
            </Text>
            <TextInput
              accessibilityLabel="Current password"
              placeholder="Current password"
              value={currentPassword}
              onChangeText={setCurrentPassword}
              secureTextEntry
              autoCapitalize="none"
              editable={!busy}
              style={styles.input}
            />
            <TextInput
              accessibilityLabel="New password"
              placeholder="New password"
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry
              autoCapitalize="none"
              maxLength={72}
              editable={!busy}
              style={styles.input}
            />
            <TextInput
              accessibilityLabel="Confirm new password"
              placeholder="Confirm new password"
              value={confirmation}
              onChangeText={setConfirmation}
              secureTextEntry
              autoCapitalize="none"
              maxLength={72}
              editable={!busy}
              style={styles.input}
            />
            {confirmation.length > 0 && newPassword !== confirmation ? (
              <Text style={styles.error}>The new passwords do not match.</Text>
            ) : null}
          </>
        )}

        {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}

        <Button
          title={busy ? "Please wait…" : passwordSaved ? "Return to sign-in" : "Save password"}
          color={colors.primary}
          disabled={busy || (!passwordSaved && !canSave)}
          onPress={() => void submit()}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { padding: 20, gap: 12 },
  title: { color: colors.text, fontSize: 24, fontWeight: "800" },
  text: { color: colors.text },
  input: {
    minHeight: 48,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    backgroundColor: colors.surface,
    color: colors.text,
  },
  error: { color: colors.danger },
});
