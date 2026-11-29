import {
  MaterialCommunityIcons,
} from "@expo/vector-icons";
import { router, type Href } from "expo-router";
import {
  SafeAreaView as SafeAreaContainer,
} from "react-native-safe-area-context";
import {
  useState,
} from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { colors } from "@/constants/theme";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/providers/AuthProvider";

export default function LoginScreen() {
  const { signIn } = useAuth();

  const [login, setLogin] =
    useState("");

  const [password, setPassword] =
    useState("");

  const [showPassword, setShowPassword] =
    useState(false);

  const [error, setError] =
    useState<string | null>(null);

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  async function handleLogin() {

    if (!login.trim() || !password) {
      setError(
        "Enter your administrator email and password.",
      );
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);

      const signedInUser = await signIn(login, password);

      router.replace(
        signedInUser.must_change_password
          ? ("/change-password" as Href)
          : "/(tabs)",
      );
    } catch (requestError) {
      setError(
        requestError instanceof ApiError
          ? requestError.message
          : "Unable to log in. Please try again.",
      );
    } finally {
      setIsSubmitting(false);
    }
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
      <KeyboardAvoidingView
        style={styles.keyboardArea}
        behavior={
          Platform.OS === "ios"
            ? "padding"
            : undefined
        }
      >
        <View style={styles.content}>
          <View style={styles.brandIcon}>
            <MaterialCommunityIcons
              name="shield-account"
              size={44}
              color={colors.primary}
            />
          </View>

          <Text style={styles.title}>
            Bandhon Noors
          </Text>

          <Text style={styles.subtitle}>
            Administrator App
          </Text>

          <View style={styles.form}>
            <Text style={styles.label}>
              Email or phone number
            </Text>

            <TextInput
              value={login}
              onChangeText={setLogin}
              placeholder="Administrator email"
              placeholderTextColor={
                colors.textMuted
              }
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              style={styles.input}
            />

            <Text style={styles.label}>
              Password
            </Text>

            <View style={styles.passwordRow}>
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Password"
                placeholderTextColor={
                  colors.textMuted
                }
                secureTextEntry={
                  !showPassword
                }
                autoCapitalize="none"
                style={
                  styles.passwordInput
                }
                onSubmitEditing={() =>
                  void handleLogin()
                }
              />

              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  showPassword
                    ? "Hide password"
                    : "Show password"
                }
                onPress={() =>
                  setShowPassword(
                    (current) => !current,
                  )
                }
                style={styles.eyeButton}
              >
                <MaterialCommunityIcons
                  name={
                    showPassword
                      ? "eye-off-outline"
                      : "eye-outline"
                  }
                  size={22}
                  color={colors.textMuted}
                />
              </Pressable>
            </View>

            {error ? (
              <Text style={styles.error}>
                {error}
              </Text>
            ) : null}

            <Pressable
              disabled={isSubmitting}
              onPress={() =>
                void handleLogin()
              }
              style={({ pressed }) => [
                styles.loginButton,
                pressed &&
                  styles.loginButtonPressed,
                isSubmitting &&
                  styles.loginButtonDisabled,
              ]}
            >
              {isSubmitting ? (
                <ActivityIndicator
                  color="#FFFFFF"
                />
              ) : (
                <>
                  <MaterialCommunityIcons
                    name="login"
                    size={21}
                    color="#FFFFFF"
                  />

                  <Text
                    style={
                      styles.loginButtonText
                    }
                  >
                    Log in
                  </Text>
                </>
              )}
            </Pressable>
          </View>

          <Text style={styles.securityText}>
            Access is restricted to active
            Bandhon Noors administrators.
          </Text>
        </View>
      </KeyboardAvoidingView>
        </SafeAreaContainer>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  keyboardArea: {
    flex: 1,
  },
  content: {
    flex: 1,
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  brandIcon: {
    width: 76,
    height: 76,
    alignSelf: "center",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 24,
    backgroundColor: colors.primarySoft,
    marginBottom: 18,
  },
  title: {
    textAlign: "center",
    color: colors.text,
    fontSize: 30,
    fontWeight: "800",
  },
  subtitle: {
    textAlign: "center",
    color: colors.textMuted,
    fontSize: 16,
    marginTop: 5,
    marginBottom: 32,
  },
  form: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 22,
    padding: 20,
    backgroundColor: colors.surface,
  },
  label: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "700",
    marginBottom: 8,
  },
  input: {
    minHeight: 52,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    paddingHorizontal: 16,
    color: colors.text,
    fontSize: 16,
    marginBottom: 18,
    backgroundColor: "#FFFFFF",
  },
  passwordRow: {
    minHeight: 52,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    marginBottom: 8,
    backgroundColor: "#FFFFFF",
  },
  passwordInput: {
    flex: 1,
    minHeight: 50,
    paddingLeft: 16,
    color: colors.text,
    fontSize: 16,
  },
  eyeButton: {
    width: 50,
    height: 50,
    alignItems: "center",
    justifyContent: "center",
  },
  error: {
    color: colors.danger,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 6,
  },
  loginButton: {
    minHeight: 54,
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 14,
    marginTop: 18,
    backgroundColor: colors.primary,
  },
  loginButtonPressed: {
    backgroundColor: colors.primaryDark,
  },
  loginButtonDisabled: {
    opacity: 0.65,
  },
  loginButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "800",
  },
  securityText: {
    marginTop: 24,
    textAlign: "center",
    color: colors.textMuted,
    fontSize: 12,
    lineHeight: 18,
  },
});
