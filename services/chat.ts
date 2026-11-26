import http from "@/lib/http";
import apiEndpoints from "@/services/endpoint";
import type {
  ChatMessage,
  ConversationSummary,
  CursorPage,
  FriendRequest,
  FriendSummary,
  StartConversationPayload,
} from "@/types/chat.type";

const chatService = {
  // GET /api/v1/chats/conversations - newest first, by cursor
  listConversations(cursor?: string | null, pageSize = 30) {
    return http.get<CursorPage<ConversationSummary>>(apiEndpoints.chats.conversations, {
      params: { cursor: cursor ?? undefined, pageSize },
    });
  },

  // POST /api/v1/chats/conversations - the existing one when it already exists
  start(payload: StartConversationPayload) {
    return http.post<ConversationSummary, StartConversationPayload>(apiEndpoints.chats.conversations, payload);
  },

  // GET /api/v1/chats/conversations/{id}/messages - older ones with direction=before
  listMessages(conversationId: string, cursor?: string | null, cursorSeq?: number | null, pageSize = 30) {
    return http.get<CursorPage<ChatMessage>>(apiEndpoints.chats.messages(conversationId), {
      params: { cursor: cursor ?? undefined, cursorSeq: cursorSeq ?? undefined, pageSize, direction: "before" },
    });
  },

  send(conversationId: string, content: string) {
    return http.post<ChatMessage, { content: string }>(apiEndpoints.chats.messages(conversationId), { content });
  },

  markRead(conversationId: string, messageId?: string) {
    return http.post<void, { messageId?: string }>(apiEndpoints.chats.read(conversationId), { messageId });
  },

  // Friends
  listFriends(search?: string) {
    return http.get<CursorPage<FriendSummary>>(apiEndpoints.friends.root, { params: { pageSize: 50, search: search || undefined } });
  },
  listPendingRequests() {
    return http.get<CursorPage<FriendRequest>>(apiEndpoints.friends.pending, { params: { pageSize: 50 } });
  },
  sendFriendRequest(addresseeId: string) {
    return http.post<FriendRequest>(`${apiEndpoints.friends.requests}?addresseeId=${addresseeId}`);
  },
  respondFriendRequest(requestId: string, accept: boolean) {
    return http.post<FriendRequest>(
      accept ? apiEndpoints.friends.accept(requestId) : apiEndpoints.friends.reject(requestId),
    );
  },
};

export default chatService;
