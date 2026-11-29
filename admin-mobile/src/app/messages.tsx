import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Redirect, router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Button,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import UnreadBadge from "@/components/UnreadBadge";
import { colors } from "@/constants/theme";
import { useAuth } from "@/providers/AuthProvider";
import {
  closeAdminChatConversation,
  getAdminChatConversation,
  getAdminChatConversations,
  sendAdminChatMessage,
} from "@/services/chat-service";
import type { AdminChatSummary, ChatConversation } from "@/types/chat";

export default function MessagesScreen() {
  const { token, user, isLoading } = useAuth();
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<AdminChatSummary | null>(null);
  const [reply, setReply] = useState("");
  const [search, setSearch] = useState("");

  const inboxKey = ["admin-chat-conversations", user?.id] as const;
  const threadKey = ["admin-chat-conversation", user?.id, selected?.id] as const;
  const canChat = Boolean(token && user && !user.must_change_password);

  const inbox = useQuery({
    queryKey: inboxKey,
    queryFn: () => getAdminChatConversations(token!),
    enabled: canChat,
    refetchInterval: 10_000,
  });

  const thread = useQuery({
    queryKey: threadKey,
    enabled: canChat && selected !== null,
    queryFn: async () => {
      const conversation = await getAdminChatConversation(token!, selected!.id);
      void queryClient.invalidateQueries({ queryKey: inboxKey });
      return conversation;
    },
    refetchInterval: 5_000,
  });

  const updateThread = useMutation({
    mutationFn: async (action: "send" | "close") => {
      if (!token || !selected) throw new Error("Open a conversation first.");

      if (action === "close") {
        return closeAdminChatConversation(token, selected.id);
      }

      const message = reply.trim();
      if (!message) throw new Error("Write a reply first.");
      return sendAdminChatMessage(token, selected.id, message);
    },
    onSuccess: (updated, action) => {
      queryClient.setQueryData<ChatConversation>(threadKey, updated);
      if (action === "send") setReply("");
      return queryClient.invalidateQueries({ queryKey: inboxKey });
    },
  });

  if (isLoading) return <ActivityIndicator style={styles.loading} color={colors.primary} />;
  if (!token || !user) return <Redirect href="/(auth)/login" />;
  if (user.must_change_password) return <Redirect href="/" />;

  function goBack() {
    if (updateThread.isPending) return;

    if (selected) {
      updateThread.reset();
      setSelected(null);
      setReply("");
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace("/");
    }
  }

  const normalizedSearch = search.trim().toLowerCase();
  const conversations = (inbox.data ?? []).filter((item) =>
    `${item.customer_name} ${item.customer_email} ${item.last_message ?? ""}`
      .toLowerCase()
      .includes(normalizedSearch),
  );

  return (
    <SafeAreaView style={styles.screen}>
      <View style={styles.heading}>
        <Button title="Back" color={colors.primary} onPress={goBack} />
        <Text style={styles.title}>{selected?.customer_name ?? "Messages"}</Text>
      </View>

      {selected ? (
        <>
          {thread.isLoading ? <ActivityIndicator color={colors.primary} /> : null}
          {thread.isError ? (
            <Button title="Retry conversation" onPress={() => void thread.refetch()} />
          ) : null}

          <FlatList
            data={thread.data?.messages ?? []}
            keyExtractor={(item) => String(item.id)}
            keyboardShouldPersistTaps="handled"
            renderItem={({ item }) => (
              <View style={styles.card}>
                <Text style={styles.label}>
                  {item.sender_type === "CUSTOMER" ? selected.customer_name : item.sender_type}
                </Text>
                <Text style={styles.text}>{item.message}</Text>
                <Text style={styles.muted}>{new Date(item.created_at).toLocaleString()}</Text>
              </View>
            )}
          />

          {updateThread.error ? (
            <Text accessibilityRole="alert" style={styles.error}>
              {updateThread.error.message}
            </Text>
          ) : null}

          {thread.data?.status === "OPEN" ? (
            <View style={styles.composer}>
              <TextInput
                accessibilityLabel="Reply"
                placeholder="Write a reply"
                style={styles.input}
                value={reply}
                onChangeText={setReply}
                editable={!updateThread.isPending}
                maxLength={1000}
                multiline
              />
              <View style={styles.actions}>
                <Button
                  title="Send"
                  color={colors.primary}
                  disabled={updateThread.isPending || !reply.trim()}
                  onPress={() => updateThread.mutate("send")}
                />
                <Button
                  title="Close chat"
                  color={colors.danger}
                  disabled={updateThread.isPending}
                  onPress={() => {
                    Alert.alert("Close this chat?", selected.customer_name, [
                      { text: "Keep open", style: "cancel" },
                      {
                        text: "Close chat",
                        style: "destructive",
                        onPress: () => updateThread.mutate("close"),
                      },
                    ]);
                  }}
                />
              </View>
            </View>
          ) : thread.data?.status === "CLOSED" ? (
            <Text style={styles.muted}>This conversation is closed.</Text>
          ) : null}
        </>
      ) : (
        <>
          <TextInput
            accessibilityLabel="Search conversations"
            placeholder="Search customer or message"
            value={search}
            onChangeText={setSearch}
            autoCapitalize="none"
            style={styles.input}
          />
          {inbox.isLoading ? <ActivityIndicator color={colors.primary} /> : null}
          {inbox.isError ? (
            <Button title="Retry inbox" onPress={() => void inbox.refetch()} />
          ) : null}

          <FlatList
            data={conversations}
            keyExtractor={(item) => String(item.id)}
            refreshing={inbox.isRefetching}
            onRefresh={() => void inbox.refetch()}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              inbox.isSuccess ? <Text style={styles.muted}>No conversations found.</Text> : undefined
            }
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="button"
                style={styles.card}
                onPress={() => setSelected(item)}
              >
                <View style={styles.heading}>
                  <Text numberOfLines={1} style={[styles.label, styles.customerName]}>
                    {item.customer_name}
                  </Text>
                  <UnreadBadge count={item.unread_count} />
                </View>
                <Text style={styles.muted}>{item.customer_email} · {item.status}</Text>
                <Text numberOfLines={2} style={styles.text}>
                  {item.last_message ?? "No messages yet"}
                </Text>
              </Pressable>
            )}
          />
        </>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: 16, gap: 12, backgroundColor: colors.background },
  loading: { flex: 1 },
  heading: { flexDirection: "row", alignItems: "center", gap: 10 },
  title: { flex: 1, color: colors.text, fontSize: 23, fontWeight: "800" },
  card: {
    marginBottom: 8,
    padding: 12,
    gap: 4,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
  },
  label: { color: colors.text, fontWeight: "800" },
  customerName: { flex: 1 },
  text: { color: colors.text },
  muted: { color: colors.textMuted, fontSize: 12 },
  error: { color: colors.danger },
  input: {
    minHeight: 46,
    maxHeight: 120,
    padding: 10,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 10,
    backgroundColor: colors.surface,
    color: colors.text,
  },
  composer: { gap: 8 },
  actions: { flexDirection: "row", gap: 10 },
});
