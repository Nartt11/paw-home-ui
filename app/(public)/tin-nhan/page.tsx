"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Check, Loader2, MessageCircle, Send, UserPlus, Users, X } from "lucide-react";
import { toast } from "sonner";

import RequireAuth from "@/components/auth/RequireAuth";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FriendButton } from "@/components/user/FriendButton";
import { UserSearch } from "@/components/user/UserSearch";
import { Textarea } from "@/components/ui/textarea";
import { APP_ROUTES } from "@/constants/routes";
import {
  sendOverSocket,
  useChatSocket,
  useConversations,
  useFriends,
  useMarkRead,
  useMessages,
  usePendingFriendRequests,
  useRespondFriendRequest,
  useSendMessage,
  useStartConversation,
} from "@/hooks/use-chat";
import { useCurrentUser } from "@/hooks/use-current-user";
import { apiErrorMessage } from "@/lib/api-error";
import { formatDateTime, formatRelativeTime } from "@/lib/datetime";
import { cn } from "@/lib/utils";
import type { ChatMessage, ConversationSummary } from "@/types/chat.type";

const TYPE_LABEL: Record<string, string> = { RESCUE: "Ca cứu hộ", ADOPTION: "Nhận nuôi" };

function initials(name?: string | null) {
  return (name ?? "?").trim().split(/\s+/).slice(-1)[0]?.charAt(0).toUpperCase() || "?";
}

function ConversationRow({
  c,
  active,
  onOpen,
}: {
  c: ConversationSummary;
  active: boolean;
  onOpen: () => void;
}) {
  return (
    <li className="min-w-0">
      <button
        type="button"
        onClick={onOpen}
        aria-current={active || undefined}
        className={cn(
          "flex w-full items-start gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-muted",
          active && "bg-primary/10 hover:bg-primary/10",
        )}
      >
        <Avatar className="size-10">
          {c.otherUserAvatarUrl ? <AvatarImage src={c.otherUserAvatarUrl} alt="" /> : null}
          <AvatarFallback>{initials(c.otherUserName)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className={cn("truncate text-sm", c.unread > 0 ? "font-semibold" : "font-medium")}>
              {c.otherUserName || "Người dùng PawHome"}
            </span>
            {c.lastTime ? <span className="ml-auto shrink-0 text-xs text-muted-foreground">{formatRelativeTime(c.lastTime)}</span> : null}
          </div>
          {TYPE_LABEL[c.type] ? (
            <p className="truncate text-xs text-primary">
              {TYPE_LABEL[c.type]}
              {c.relatedInfo ? ` · ${c.relatedInfo}` : c.name ? ` · ${c.name}` : ""}
            </p>
          ) : null}
          <div className="flex items-center gap-2">
            <p className={cn("truncate text-sm", c.unread > 0 ? "text-foreground" : "text-muted-foreground")}>
              {c.lastMessage || "Chưa có tin nhắn"}
            </p>
            {c.unread > 0 ? (
              <Badge className="ml-auto h-5 min-w-5 shrink-0 justify-center rounded-full px-1.5">{c.unread}</Badge>
            ) : null}
          </div>
        </div>
      </button>
    </li>
  );
}

function Thread({ conversation, myId, onBack }: { conversation: ConversationSummary; myId: string; onBack: () => void }) {
  const messagesQuery = useMessages(conversation.id);
  const send = useSendMessage(conversation.id);
  const markRead = useMarkRead();
  const [draft, setDraft] = React.useState("");
  const [peerTyping, setPeerTyping] = React.useState(false);
  const bottomRef = React.useRef<HTMLDivElement | null>(null);
  const typingTimer = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  useChatSocket(true, (event) => {
    if (event.conversationId !== conversation.id || event.type !== "typing") return;
    setPeerTyping(event.payload === true || event.payload === "true");
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => setPeerTyping(false), 4000);
  });

  const messages = React.useMemo(() => {
    const all = (messagesQuery.data?.pages ?? []).flatMap((p) => p.items);
    const seen = new Set<string>();
    return all
      .filter((m) => (seen.has(m.id) ? false : (seen.add(m.id), true)))
      .sort((a, b) => (a.messageSeq ?? 0) - (b.messageSeq ?? 0) || a.time.localeCompare(b.time));
  }, [messagesQuery.data]);

  const last = messages[messages.length - 1];
  const markReadMutate = markRead.mutate;
  React.useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
    if (last && last.senderId !== myId) markReadMutate({ conversationId: conversation.id, messageId: last.id });
  }, [last, myId, conversation.id, markReadMutate]);

  const submit = async () => {
    const content = draft.trim();
    if (!content) return;
    setDraft("");
    try {
      await send.mutateAsync(content);
    } catch (error) {
      setDraft(content);
      toast.error(apiErrorMessage(error, "Chưa gửi được tin nhắn."));
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col">
      <header className="flex items-center gap-3 border-b px-4 py-3">
        <Button variant="ghost" size="icon" className="md:hidden" onClick={onBack} aria-label="Về danh sách">
          <ArrowLeft />
        </Button>
        <Avatar className="size-9">
          {conversation.otherUserAvatarUrl ? <AvatarImage src={conversation.otherUserAvatarUrl} alt="" /> : null}
          <AvatarFallback>{initials(conversation.otherUserName)}</AvatarFallback>
        </Avatar>
        <div className="min-w-0">
          <p className="truncate font-semibold">{conversation.otherUserName || "Người dùng PawHome"}</p>
          <p className="truncate text-xs text-muted-foreground">
            {peerTyping
              ? "Đang soạn tin..."
              : TYPE_LABEL[conversation.type]
                ? `${TYPE_LABEL[conversation.type]}${conversation.relatedInfo ? ` · ${conversation.relatedInfo}` : ""}`
                : "Tin nhắn riêng"}
          </p>
        </div>
      </header>

      <div className="min-h-0 flex-1 space-y-2 overflow-y-auto px-4 py-4" aria-live="polite">
        {messagesQuery.hasNextPage ? (
          <div className="text-center">
            <Button variant="ghost" size="sm" onClick={() => messagesQuery.fetchNextPage()} disabled={messagesQuery.isFetchingNextPage}>
              Xem tin cũ hơn
            </Button>
          </div>
        ) : null}
        {messagesQuery.isPending ? (
          <div className="flex justify-center py-10 text-muted-foreground">
            <Loader2 className="animate-spin" aria-hidden />
          </div>
        ) : messages.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">Gửi lời chào để bắt đầu.</p>
        ) : (
          messages.map((m: ChatMessage) => {
            const mine = m.senderId === myId;
            return (
              <div key={m.id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
                <div
                  className={cn(
                    "max-w-[75%] whitespace-pre-wrap break-words rounded-2xl px-3.5 py-2 text-sm",
                    mine ? "rounded-br-sm bg-primary text-primary-foreground" : "rounded-bl-sm bg-muted",
                  )}
                  title={formatDateTime(m.time)}
                >
                  {m.content}
                </div>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      <form
        className="flex items-end gap-2 border-t p-3"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <Textarea
          rows={1}
          value={draft}
          placeholder="Nhập tin nhắn..."
          aria-label="Tin nhắn"
          className="max-h-32 min-h-10 resize-none"
          onChange={(e) => {
            setDraft(e.target.value);
            sendOverSocket({ type: "typing", conversationId: conversation.id, payload: e.target.value.length > 0 });
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void submit();
            }
          }}
        />
        <Button type="submit" size="icon" disabled={!draft.trim() || send.isPending} aria-label="Gửi">
          {send.isPending ? <Loader2 className="animate-spin" /> : <Send />}
        </Button>
      </form>
    </div>
  );
}

function FriendsTab({ myId, onOpenConversation }: { myId?: string; onOpenConversation: (id: string) => void }) {
  const [search, setSearch] = React.useState("");
  const friends = useFriends(search);
  const pending = usePendingFriendRequests();
  const respond = useRespondFriendRequest();
  const start = useStartConversation();

  const message = async (userId: string) => {
    try {
      const c = await start.mutateAsync({ type: "GENERAL", participantId: userId });
      onOpenConversation(c.id);
    } catch (error) {
      toast.error(apiErrorMessage(error));
    }
  };

  const requests = pending.data?.items ?? [];

  return (
    <div className="space-y-4 px-2">
      {requests.length > 0 ? (
        <section className="space-y-2">
          <h3 className="px-1 text-xs font-semibold uppercase text-muted-foreground">Lời mời kết bạn</h3>
          <ul className="space-y-1">
            {requests.map((r) => (
              <li key={r.id} className="flex items-center gap-3 rounded-xl px-2 py-2">
                <Avatar className="size-9">
                  {r.requesterAvatarUrl ? <AvatarImage src={r.requesterAvatarUrl} alt="" /> : null}
                  <AvatarFallback>{initials(r.requesterName)}</AvatarFallback>
                </Avatar>
                <Link
                  href={APP_ROUTES.userProfile(r.requesterId)}
                  className="min-w-0 flex-1 truncate text-sm font-medium hover:underline"
                >
                  {r.requesterName || "Người dùng PawHome"}
                </Link>
                <Button
                  size="icon"
                  className="size-8"
                  aria-label="Đồng ý"
                  disabled={respond.isPending}
                  onClick={() => respond.mutate({ requestId: r.id, accept: true }, { onSuccess: () => toast.success("Đã thành bạn bè.") })}
                >
                  <Check />
                </Button>
                <Button
                  size="icon"
                  variant="outline"
                  className="size-8"
                  aria-label="Từ chối"
                  disabled={respond.isPending}
                  onClick={() => respond.mutate({ requestId: r.id, accept: false })}
                >
                  <X />
                </Button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className="space-y-2">
        <h3 className="px-1 text-xs font-semibold uppercase text-muted-foreground">Tìm người để kết bạn</h3>
        <UserSearch
          placeholder="Tên hoặc tên đăng nhập"
          excludeIds={[...(myId ? [myId] : []), ...(friends.data?.items ?? []).map((f) => f.userId)]}
          renderAction={(user) => <FriendButton userId={user.userId} size="sm" />}
        />
      </section>

      <section className="space-y-2">
        <h3 className="px-1 text-xs font-semibold uppercase text-muted-foreground">Bạn bè của tôi</h3>
        <Input placeholder="Tìm bạn bè" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Tìm bạn bè" />
        {friends.isPending ? (
          <p className="px-1 text-sm text-muted-foreground">Đang tải...</p>
        ) : (friends.data?.items ?? []).length === 0 ? (
          <p className="px-1 py-6 text-center text-sm text-muted-foreground">
            <UserPlus className="mx-auto mb-2 size-6" aria-hidden />
            Chưa có bạn bè. Tìm người bạn cùng cứu hộ ở ô phía trên để kết bạn và nhắn tin nhanh hơn.
          </p>
        ) : (
          <ul className="space-y-1">
            {(friends.data?.items ?? []).map((f) => (
              <li key={f.userId} className="flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-muted">
                <Avatar className="size-9">
                  {f.avatarUrl ? <AvatarImage src={f.avatarUrl} alt="" /> : null}
                  <AvatarFallback>{initials(f.fullName)}</AvatarFallback>
                </Avatar>
                <Link
                  href={APP_ROUTES.userProfile(f.userId)}
                  className="min-w-0 flex-1 truncate text-sm font-medium hover:underline"
                >
                  {f.fullName || f.username}
                </Link>
                <Button size="sm" variant="outline" onClick={() => message(f.userId)} disabled={start.isPending}>
                  <MessageCircle /> Nhắn
                </Button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function Messages() {
  const router = useRouter();
  const params = useSearchParams();
  const openId = params.get("c");
  const { data: me } = useCurrentUser();
  const conversationsQuery = useConversations();
  useChatSocket(true);
  const conversations = conversationsQuery.data?.items ?? [];
  const active = conversations.find((c) => c.id === openId) ?? null;

  const open = (id: string | null) => router.replace(id ? `${APP_ROUTES.MESSAGES}?c=${id}` : APP_ROUTES.MESSAGES);

  return (
    <div className="mx-auto w-full max-w-6xl px-0 py-0 md:px-4 md:py-8">
      <div className="grid h-[calc(100dvh-4rem)] overflow-hidden border bg-card md:h-[calc(100dvh-10rem)] md:grid-cols-[340px_1fr] md:rounded-2xl">
        <aside className={cn("flex min-h-0 min-w-0 flex-col border-r", active && "hidden md:flex")}>
          <div className="px-4 pb-2 pt-4">
            <h1 className="text-xl font-bold">Tin nhắn</h1>
          </div>
          <Tabs defaultValue="inbox" className="flex min-h-0 flex-1 flex-col">
            <TabsList className="mx-4">
              <TabsTrigger value="inbox">
                <MessageCircle aria-hidden /> Trò chuyện
              </TabsTrigger>
              <TabsTrigger value="friends">
                <Users aria-hidden /> Bạn bè
              </TabsTrigger>
            </TabsList>
            <TabsContent value="inbox" className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
              {conversationsQuery.isPending ? (
                <p className="px-2 text-sm text-muted-foreground">Đang tải...</p>
              ) : conversations.length === 0 ? (
                <p className="px-4 py-10 text-center text-sm text-muted-foreground">
                  Chưa có cuộc trò chuyện nào. Nhắn cho bạn bè, người báo ca bạn đang giúp, hoặc trung tâm bạn nộp đơn.
                </p>
              ) : (
                <ul className="space-y-0.5">
                  {conversations.map((c) => (
                    <ConversationRow key={c.id} c={c} active={c.id === openId} onOpen={() => open(c.id)} />
                  ))}
                </ul>
              )}
            </TabsContent>
            <TabsContent value="friends" className="min-h-0 flex-1 overflow-y-auto py-2">
              <FriendsTab myId={me?.userId} onOpenConversation={(id) => open(id)} />
            </TabsContent>
          </Tabs>
        </aside>

        <section className={cn("min-h-0 min-w-0", !active && "hidden md:block")}>
          {active && me?.userId ? (
            <Thread key={active.id} conversation={active} myId={me.userId} onBack={() => open(null)} />
          ) : (
            <div className="flex h-full flex-col items-center justify-center gap-2 p-8 text-center text-muted-foreground">
              <MessageCircle className="size-10" aria-hidden />
              <p>Chọn một cuộc trò chuyện để xem tin nhắn.</p>
              <Button asChild variant="link">
                <Link href={APP_ROUTES.HOME}>Về trang chủ</Link>
              </Button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default function MessagesPage() {
  return (
    <RequireAuth>
      <React.Suspense fallback={null}>
        <Messages />
      </React.Suspense>
    </RequireAuth>
  );
}
