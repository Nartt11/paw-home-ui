"use client";

import * as React from "react";
import { useInfiniteQuery, useMutation, useQuery, useQueryClient, type InfiniteData } from "@tanstack/react-query";

import { tokenStorage } from "@/lib/http";
import chatService from "@/services/chat";
import type { ChatMessage, ChatSocketEvent, CursorPage, StartConversationPayload } from "@/types/chat.type";

export const chatKeys = {
  all: ["chats"] as const,
  conversations: () => [...chatKeys.all, "conversations"] as const,
  messages: (id: string) => [...chatKeys.all, "messages", id] as const,
  friends: (search?: string) => [...chatKeys.all, "friends", search ?? ""] as const,
  pending: () => [...chatKeys.all, "pending"] as const,
};

// ── One socket for the whole app ────────────────────────────────────────────────

type Listener = (event: ChatSocketEvent) => void;
const listeners = new Set<Listener>();
let socket: WebSocket | null = null;
let retry: ReturnType<typeof setTimeout> | null = null;
let attempts = 0;

function socketUrl(token: string) {
  const api = process.env.NEXT_PUBLIC_API_URL ?? "";
  const origin = api.replace(/\/api\/v\d+\/?$/, "").replace(/^http/, "ws");
  return `${origin}/chat-ws?token=${encodeURIComponent(token)}`;
}

function connect() {
  if (typeof window === "undefined" || socket || listeners.size === 0) return;
  const token = tokenStorage.getAccessToken();
  if (!token) return;
  const ws = new WebSocket(socketUrl(token));
  socket = ws;
  ws.onopen = () => {
    attempts = 0;
  };
  ws.onmessage = (message) => {
    try {
      const event = JSON.parse(message.data) as ChatSocketEvent;
      listeners.forEach((listener) => listener(event));
    } catch {
      // not ours
    }
  };
  ws.onclose = () => {
    socket = null;
    if (listeners.size === 0) return;
    // back off: 1 s, 2 s, 4 s... up to 30 s; a fresh token is read on each try
    const delay = Math.min(30_000, 1000 * 2 ** attempts++);
    retry = setTimeout(() => {
      retry = null;
      connect();
    }, delay);
  };
}

function subscribe(listener: Listener) {
  listeners.add(listener);
  connect();
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      if (retry) clearTimeout(retry);
      retry = null;
      socket?.close();
      socket = null;
    }
  };
}

/** Sends over the socket when it is open; false means use REST instead. */
export function sendOverSocket(body: object) {
  if (socket?.readyState === WebSocket.OPEN) {
    socket.send(JSON.stringify(body));
    return true;
  }
  return false;
}

/**
 * Keeps the inbox and any open conversation current from /chat-ws. Mount it wherever chat state
 * is shown; every mount shares one connection.
 */
export function useChatSocket(enabled: boolean, onEvent?: Listener) {
  const queryClient = useQueryClient();
  const handler = React.useRef(onEvent);
  React.useEffect(() => {
    handler.current = onEvent;
  }, [onEvent]);

  React.useEffect(() => {
    if (!enabled) return;
    return subscribe((event) => {
      if (event.type === "message" && event.conversationId) {
        const message = event.payload as ChatMessage;
        queryClient.setQueryData<InfiniteData<CursorPage<ChatMessage>>>(chatKeys.messages(event.conversationId), (data) => {
          if (!data || data.pages.some((p) => p.items.some((m) => m.id === message.id))) return data;
          const [first, ...rest] = data.pages;
          return { ...data, pages: [{ ...first, items: [message, ...first.items] }, ...rest] };
        });
      }
      if (event.type === "message" || event.type === "conversation_update" || event.type === "read") {
        queryClient.invalidateQueries({ queryKey: chatKeys.conversations() });
      }
      handler.current?.(event);
    });
  }, [enabled, queryClient]);
}

// ── Queries and mutations ───────────────────────────────────────────────────────

export function useConversations(enabled = true) {
  return useQuery({
    queryKey: chatKeys.conversations(),
    queryFn: () => chatService.listConversations(),
    enabled,
  });
}

/** Messages newest first, page by page going back in time. */
export function useMessages(conversationId?: string) {
  return useInfiniteQuery({
    queryKey: chatKeys.messages(conversationId ?? ""),
    queryFn: ({ pageParam }) =>
      chatService.listMessages(conversationId as string, pageParam?.cursor, pageParam?.cursorSeq),
    initialPageParam: null as { cursor?: string | null; cursorSeq?: number | null } | null,
    getNextPageParam: (last) => (last.hasMore ? { cursor: last.nextCursor, cursorSeq: last.nextCursorSeq } : undefined),
    enabled: !!conversationId,
  });
}

export function useSendMessage(conversationId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (content: string) => chatService.send(conversationId, content),
    onSuccess: (message) => {
      queryClient.setQueryData<InfiniteData<CursorPage<ChatMessage>>>(chatKeys.messages(conversationId), (data) => {
        if (!data || data.pages.some((p) => p.items.some((m) => m.id === message.id))) return data;
        const [first, ...rest] = data.pages;
        return { ...data, pages: [{ ...first, items: [message, ...first.items] }, ...rest] };
      });
      queryClient.invalidateQueries({ queryKey: chatKeys.conversations() });
    },
  });
}

export function useMarkRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ conversationId, messageId }: { conversationId: string; messageId?: string }) =>
      chatService.markRead(conversationId, messageId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: chatKeys.conversations() }),
  });
}

export function useStartConversation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: StartConversationPayload) => chatService.start(payload),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: chatKeys.conversations() }),
  });
}

export function useFriends(search?: string, enabled = true) {
  return useQuery({
    queryKey: chatKeys.friends(search),
    queryFn: () => chatService.listFriends(search),
    enabled,
  });
}

export function usePendingFriendRequests(enabled = true) {
  return useQuery({ queryKey: chatKeys.pending(), queryFn: chatService.listPendingRequests, enabled });
}

export function useRespondFriendRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ requestId, accept }: { requestId: string; accept: boolean }) =>
      chatService.respondFriendRequest(requestId, accept),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: chatKeys.all }),
  });
}

export function useSendFriendRequest() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (userId: string) => chatService.sendFriendRequest(userId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: chatKeys.all }),
  });
}
