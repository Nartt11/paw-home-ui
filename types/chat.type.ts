export type ConversationType = "GENERAL" | "RESCUE" | "ADOPTION";

/** GET /chats/conversations: one row of the inbox. */
export interface ConversationSummary {
  id: string;
  type: ConversationType;
  name?: string | null;
  otherUserId?: string | null;
  otherUserName?: string | null;
  otherUserAvatarUrl?: string | null;
  lastMessage?: string | null;
  lastTime?: string | null;
  unread: number;
  relatedInfo?: string | null;
  relatedEntityId?: string | null;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  content: string;
  time: string;
  messageSeq?: number | null;
  seen?: boolean;
}

export interface CursorPage<T> {
  items: T[];
  nextCursor?: string | null;
  nextCursorSeq?: number | null;
  hasMore: boolean;
}

export interface StartConversationPayload {
  type: ConversationType;
  participantId: string;
  /** Rescue conversations: the case they are about. */
  rescueCaseId?: string;
  name?: string;
  relatedInfo?: string;
}

export interface FriendSummary {
  userId: string;
  username?: string;
  fullName?: string;
  avatarUrl?: string | null;
  createdAt?: string;
}

export interface FriendRequest {
  id: string;
  requesterId: string;
  requesterName?: string;
  requesterAvatarUrl?: string | null;
  addresseeId: string;
  status: "PENDING" | "ACCEPTED" | "REJECTED";
  createdAt: string;
}

/** What /chat-ws pushes. */
export interface ChatSocketEvent {
  type: "message" | "ack" | "read" | "typing" | "presence" | "conversation_update" | "notification";
  conversationId?: string;
  payload?: unknown;
  readerId?: string;
  userId?: string;
}
