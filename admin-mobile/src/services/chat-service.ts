import { apiRequest } from "@/lib/api";
import type { AdminChatSummary, ChatConversation } from "@/types/chat";

export function getAdminChatConversations(token: string) {
  return apiRequest<AdminChatSummary[]>("/admin/chat", { token });
}

export function getAdminChatConversation(token: string, id: number) {
  return apiRequest<ChatConversation>(`/admin/chat/${id}`, { token });
}

export function sendAdminChatMessage(token: string, id: number, message: string) {
  return apiRequest<ChatConversation>(`/admin/chat/${id}/messages`, {
    method: "POST",
    token,
    body: JSON.stringify({ message }),
  });
}

export function closeAdminChatConversation(token: string, id: number) {
  return apiRequest<ChatConversation>(`/admin/chat/${id}/close`, {
    method: "PATCH",
    token,
  });
}
