export interface AdminChatSummary {
  id: number;
  customer_name: string;
  customer_email: string;
  status: "OPEN" | "CLOSED";
  unread_count: number;
  last_message: string | null;
}

export interface ChatMessage {
  id: number;
  sender_type: "CUSTOMER" | "ADMIN" | "ASSISTANT";
  message: string;
  created_at: string;
}

export interface ChatConversation {
  id: number;
  status: "OPEN" | "CLOSED";
  messages: ChatMessage[];
}
