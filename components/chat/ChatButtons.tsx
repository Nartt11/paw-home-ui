"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, MessageCircle } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { APP_ROUTES } from "@/constants/routes";
import { useChatSocket, useConversations, useStartConversation } from "@/hooks/use-chat";
import { apiErrorMessage } from "@/lib/api-error";
import { cn } from "@/lib/utils";
import type { StartConversationPayload } from "@/types/chat.type";

/** Header link to the inbox, with the number of unread messages kept live by the chat socket. */
export function MessagesButton({ className }: { className?: string }) {
  const conversations = useConversations();
  useChatSocket(true);
  const unread = (conversations.data?.items ?? []).reduce((sum, c) => sum + (c.unread ?? 0), 0);
  return (
    <Link
      href={APP_ROUTES.MESSAGES}
      className={cn("relative inline-flex size-9 items-center justify-center rounded-full hover:bg-muted", className)}
      aria-label={unread > 0 ? `Tin nhắn, ${unread} chưa đọc` : "Tin nhắn"}
    >
      <MessageCircle className="size-5" aria-hidden />
      {unread > 0 ? (
        <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold text-primary-foreground">
          {unread > 9 ? "9+" : unread}
        </span>
      ) : null}
    </Link>
  );
}

/** Opens (or creates) the conversation with someone and goes to it. */
export function StartChatButton({
  payload,
  label = "Nhắn tin",
  variant = "outline",
}: {
  payload: StartConversationPayload;
  label?: string;
  variant?: "outline" | "default" | "ghost";
}) {
  const router = useRouter();
  const start = useStartConversation();
  return (
    <Button
      variant={variant}
      disabled={start.isPending}
      onClick={async () => {
        try {
          const c = await start.mutateAsync(payload);
          router.push(`${APP_ROUTES.MESSAGES}?c=${c.id}`);
        } catch (error) {
          toast.error(apiErrorMessage(error, "Chưa mở được cuộc trò chuyện."));
        }
      }}
    >
      {start.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <MessageCircle aria-hidden />}
      {label}
    </Button>
  );
}
