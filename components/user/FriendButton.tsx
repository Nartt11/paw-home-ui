"use client";

import * as React from "react";
import { Check, Loader2, UserPlus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useFriends, usePendingFriendRequests, useRespondFriendRequest, useSendFriendRequest } from "@/hooks/use-chat";
import { apiErrorMessage } from "@/lib/api-error";
import { HttpError } from "@/lib/http";

/**
 * Add someone as a friend. Already friends: says so and offers nothing, because the
 * backend turns a repeated request back into a pending one. They asked you first:
 * accepts their request instead of sending one.
 */
export function FriendButton({ userId, size = "default" }: { userId: string; size?: "default" | "sm" }) {
  const friends = useFriends();
  const pending = usePendingFriendRequests();
  const send = useSendFriendRequest();
  const respond = useRespondFriendRequest();
  const [sent, setSent] = React.useState(false);

  const isFriend = (friends.data?.items ?? []).some((f) => f.userId === userId);
  const theirRequest = (pending.data?.items ?? []).find((r) => r.requesterId === userId);

  if (friends.isPending) {
    return (
      <Button variant="outline" size={size} disabled>
        <Loader2 className="animate-spin" aria-hidden /> Kết bạn
      </Button>
    );
  }

  if (isFriend) {
    return (
      <Button variant="outline" size={size} disabled>
        <Check aria-hidden /> Bạn bè
      </Button>
    );
  }

  if (theirRequest) {
    return (
      <Button
        size={size}
        disabled={respond.isPending}
        onClick={() =>
          respond.mutate(
            { requestId: theirRequest.id, accept: true },
            {
              onSuccess: () => toast.success("Đã thành bạn bè."),
              onError: (error) => toast.error(apiErrorMessage(error)),
            },
          )
        }
      >
        {respond.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <Check aria-hidden />}
        Đồng ý kết bạn
      </Button>
    );
  }

  if (sent) {
    return (
      <Button variant="outline" size={size} disabled>
        <Check aria-hidden /> Đã gửi lời mời
      </Button>
    );
  }

  return (
    <Button
      variant="outline"
      size={size}
      disabled={send.isPending}
      onClick={() =>
        send.mutate(userId, {
          onSuccess: () => {
            setSent(true);
            toast.success("Đã gửi lời mời kết bạn.");
          },
          onError: (error) => {
            // A request between the two of you is already waiting.
            if (error instanceof HttpError && error.errorCode === "FRIEND_EXISTS") {
              setSent(true);
              toast.info("Đã có lời mời kết bạn đang chờ.");
              return;
            }
            toast.error(apiErrorMessage(error, "Chưa gửi được lời mời."));
          },
        })
      }
    >
      {send.isPending ? <Loader2 className="animate-spin" aria-hidden /> : <UserPlus aria-hidden />}
      Kết bạn
    </Button>
  );
}
