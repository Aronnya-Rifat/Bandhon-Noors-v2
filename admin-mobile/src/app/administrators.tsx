import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Redirect, router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { colors } from "@/constants/theme";
import { useAuth } from "@/providers/AuthProvider";
import {
  getAdminStaff,
  updateAdminStaffStatus,
  createAdminStaff,
  type AdminStaffUser,
} from "@/services/staff-service";

export default function AdministratorsScreen() {
  const { user, token, isLoading } = useAuth();
  const queryClient = useQueryClient();
  const canManage = Boolean(token && user?.role === "SUPER_ADMIN");
  const queryKey = ["admin-staff", user?.id] as const;
    const [showCreateForm, setShowCreateForm] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");

  function closeCreateForm() {
    setName("");
    setEmail("");
    setPhone("");
    setPassword("");
    setShowCreateForm(false);
  }

  const createStaff = useMutation({
    mutationFn: async () => {
      if (!token || !canManage) {
        throw new Error("A super administrator session is required.");
      }

      await createAdminStaff(token, {
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim() || null,
        password,
      });
    },
    onSuccess: () => {
      closeCreateForm();
      return queryClient.invalidateQueries({ queryKey });
    },
  });

  const canSubmit =
    name.trim().length >= 2 &&
    email.trim().length > 0 &&
    password.length >= 12;
  const staff = useQuery({
    queryKey,
    enabled: canManage,
    queryFn: () => getAdminStaff(token!),
  });

  const changeStatus = useMutation({
    mutationFn: (account: AdminStaffUser) => {
      if (!token || !canManage) {
        throw new Error("A super administrator session is required.");
      }

      return updateAdminStaffStatus(token, account.id, !account.is_active);
    },
    onSuccess: (updated) => {
      queryClient.setQueryData<AdminStaffUser[]>(queryKey, (current) =>
        current?.map((account) => (account.id === updated.id ? updated : account)),
      );
      return queryClient.invalidateQueries({ queryKey });
    },
  });

  if (isLoading) {
    return <ActivityIndicator style={styles.loading} color={colors.primary} />;
  }

  if (!token) {
    return <Redirect href="/(auth)/login" />;
  }

  if (!canManage) {
    return <Redirect href="/" />;
  }

  function confirmStatusChange(account: AdminStaffUser) {
    const action = account.is_active ? "Deactivate" : "Activate";

    Alert.alert(`${action} administrator?`, `${action} ${account.name}?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: action,
        style: account.is_active ? "destructive" : "default",
        onPress: () => changeStatus.mutate(account),
      },
    ]);
  }

  return (
    <SafeAreaView style={styles.screen}>
      <Pressable
        accessibilityRole="button"
        style={styles.button}
        onPress={() => {
          if (router.canGoBack()) router.back();
          else router.replace("/");
        }}
      >
        <Text style={styles.action}>Back</Text>
      </Pressable>

      <Text style={styles.title}>Administrators</Text>

      {changeStatus.error ? (
        <Text accessibilityRole="alert" style={styles.error}>
          {changeStatus.error.message}
        </Text>
      ) : null}

      {staff.isLoading ? (
        <ActivityIndicator color={colors.primary} />
      ) : staff.isError && !staff.data ? (
        <Pressable
          accessibilityRole="button"
          style={styles.button}
          onPress={() => void staff.refetch()}
        >
          <Text style={styles.error}>Could not load administrators. Tap to retry.</Text>
        </Pressable>
      ) : (
        <FlatList
          data={staff.data ?? []}
                    ListHeaderComponent={
            showCreateForm ? (
              <View style={styles.card}>
                <Text style={styles.name}>New administrator</Text>

                <TextInput
                  accessibilityLabel="Full name"
                  placeholder="Full name"
                  value={name}
                  onChangeText={setName}
                  maxLength={100}
                  editable={!createStaff.isPending}
                  style={styles.input}
                />
                <TextInput
                  accessibilityLabel="Email address"
                  placeholder="Email address"
                  value={email}
                  onChangeText={setEmail}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!createStaff.isPending}
                  style={styles.input}
                />
                <TextInput
                  accessibilityLabel="Phone number, optional"
                  placeholder="Phone number (optional)"
                  value={phone}
                  onChangeText={setPhone}
                  keyboardType="phone-pad"
                  maxLength={20}
                  editable={!createStaff.isPending}
                  style={styles.input}
                />
                <TextInput
                  accessibilityLabel="Temporary password"
                  placeholder="Temporary password"
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry
                  autoCapitalize="none"
                  autoCorrect={false}
                  maxLength={72}
                  editable={!createStaff.isPending}
                  style={styles.input}
                />

                <Text style={styles.detail}>
                  Use at least 12 characters. The administrator must change
                  this password at first sign-in.
                </Text>

                {createStaff.error ? (
                  <Text accessibilityRole="alert" style={styles.error}>
                    {createStaff.error.message}
                  </Text>
                ) : null}

                <View style={styles.formActions}>
                  <Pressable
                    accessibilityRole="button"
                    disabled={createStaff.isPending}
                    onPress={closeCreateForm}
                    style={styles.button}
                  >
                    <Text style={styles.detail}>Cancel</Text>
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    disabled={!canSubmit || createStaff.isPending}
                    onPress={() => createStaff.mutate()}
                    style={[
                      styles.button,
                      (!canSubmit || createStaff.isPending) && styles.disabled,
                    ]}
                  >
                    <Text style={styles.action}>
                      {createStaff.isPending ? "Creating…" : "Create administrator"}
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : (
              <Pressable
                accessibilityRole="button"
                disabled={createStaff.isPending}
                onPress={() => {
                  createStaff.reset();
                  setShowCreateForm(true);
                }}
                style={styles.button}
              >
                <Text style={styles.action}>+ Add administrator</Text>
              </Pressable>
            )
          }
          keyboardShouldPersistTaps="handled"
          keyExtractor={(item) => String(item.id)}
          refreshing={staff.isRefetching}
          onRefresh={() => void staff.refetch()}
          ListEmptyComponent={<Text style={styles.detail}>No administrators found.</Text>}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.detail}>{item.email}</Text>
              {item.phone ? <Text style={styles.detail}>{item.phone}</Text> : null}
              <Text style={styles.detail}>
                {item.role === "SUPER_ADMIN" ? "Super administrator" : "Administrator"}
                {" · "}
                {item.is_active ? "Active" : "Inactive"}
              </Text>

              {item.id !== user?.id && item.role === "ADMIN" ? (
                <Pressable
                  accessibilityRole="button"
                  disabled={changeStatus.isPending}
                  onPress={() => confirmStatusChange(item)}
                  style={[styles.button, changeStatus.isPending && styles.disabled]}
                >
                  <Text style={item.is_active ? styles.error : styles.action}>
                    {changeStatus.isPending && changeStatus.variables?.id === item.id
                      ? "Saving…"
                      : item.is_active
                        ? "Deactivate"
                        : "Activate"}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          )}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1 },
  screen: { flex: 1, paddingHorizontal: 18, backgroundColor: colors.background },
  title: { color: colors.text, fontSize: 24, fontWeight: "800", marginBottom: 14 },
  card: {
    padding: 14,
    gap: 5,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 14,
    backgroundColor: colors.surface,
  },
  name: { color: colors.text, fontSize: 16, fontWeight: "800" },
  detail: { color: colors.textMuted, fontSize: 14 },
  button: { alignSelf: "flex-start", minHeight: 44, justifyContent: "center" },
  action: { color: colors.primary, fontWeight: "800" },
  error: { color: colors.danger },
    input: {
    minHeight: 46,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    color: colors.text,
    backgroundColor: colors.surface,
  },
  formActions: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 18,
  },
  disabled: { opacity: 0.5 },
});
