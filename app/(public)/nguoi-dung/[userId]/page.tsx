"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Building, CalendarDays, MapPin, UserX } from "lucide-react";

import RequireAuth from "@/components/auth/RequireAuth";
import { StartChatButton } from "@/components/chat/ChatButtons";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { FriendButton } from "@/components/user/FriendButton";
import { ReputationCard } from "@/components/user/ReputationCard";
import { UserAvatar } from "@/components/user/UserSearch";
import { APP_ROUTES } from "@/constants/routes";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useUserDetail } from "@/hooks/use-user";
import { formatDate } from "@/lib/datetime";

function UserProfile({ userId }: { userId: string }) {
  const { data: me } = useCurrentUser();
  const userQuery = useUserDetail(userId);
  const user = userQuery.data;
  const isMe = me?.userId === userId;

  if (userQuery.isPending) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-40 w-full rounded-2xl" />
        <Skeleton className="h-24 w-full rounded-2xl" />
      </div>
    );
  }

  if (userQuery.isError || !user) {
    return (
      <Card className="rounded-2xl">
        <CardContent className="flex flex-col items-center gap-3 py-12 text-center text-muted-foreground">
          <UserX className="size-10" aria-hidden />
          <p>Không tìm thấy người dùng này. Có thể tài khoản đã bị khoá hoặc đường dẫn bị sai.</p>
          <Button asChild variant="link">
            <Link href={APP_ROUTES.COMMUNITY}>Về cộng đồng</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const name = user.fullName || user.username;

  return (
    <div className="space-y-4">
      <Card className="rounded-2xl">
        <CardContent className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center">
          <UserAvatar name={name} url={user.avatarUrl} className="size-20" fallbackClassName="text-2xl font-semibold" />
          <div className="min-w-0 flex-1 space-y-1">
            <h1 className="truncate text-2xl font-bold">{name}</h1>
            <p className="text-sm text-muted-foreground">@{user.username}</p>
            <ul className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-sm text-muted-foreground">
              {user.provinceName ? (
                <li className="flex items-center gap-1">
                  <MapPin className="size-4" aria-hidden /> {user.provinceName}
                </li>
              ) : null}
              {user.organizationName ? (
                <li className="flex items-center gap-1">
                  <Building className="size-4" aria-hidden /> {user.organizationName}
                </li>
              ) : null}
              {user.createdAt ? (
                <li className="flex items-center gap-1">
                  <CalendarDays className="size-4" aria-hidden /> Tham gia {formatDate(user.createdAt)}
                </li>
              ) : null}
            </ul>
          </div>
          <div className="flex flex-wrap gap-2 sm:flex-col sm:items-stretch">
            {isMe ? (
              <Button asChild variant="outline">
                <Link href={APP_ROUTES.USER_SETTING}>Sửa hồ sơ của tôi</Link>
              </Button>
            ) : (
              <>
                <StartChatButton payload={{ type: "GENERAL", participantId: userId }} variant="default" />
                <FriendButton userId={userId} />
              </>
            )}
          </div>
        </CardContent>
      </Card>

      <ReputationCard userId={userId} explain={isMe} />
    </div>
  );
}

export default function UserProfilePage() {
  const { userId } = useParams<{ userId: string }>();
  return (
    <RequireAuth>
      <div className="mx-auto w-full max-w-3xl px-4 py-10">{userId ? <UserProfile userId={userId} /> : null}</div>
    </RequireAuth>
  );
}
