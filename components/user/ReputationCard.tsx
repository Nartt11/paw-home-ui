"use client";

import { ShieldCheck } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { useUserReputation } from "@/hooks/use-user";
import { formatDate } from "@/lib/datetime";
import { cn } from "@/lib/utils";

const LEVEL_LABEL: Record<string, string> = {
  NEW: "Thành viên mới",
  BRONZE: "Đồng",
  SILVER: "Bạc",
  GOLD: "Vàng",
  PLATINUM: "Bạch kim",
};

export function reputationLevelLabel(level?: string | null) {
  if (!level) return "";
  return LEVEL_LABEL[level] ?? level;
}

/**
 * A person's reputation (GET /users/{id}/reputation). `explain` adds how the score
 * moves, for the person's own profile.
 */
export function ReputationCard({
  userId,
  explain = false,
  className,
}: {
  userId?: string;
  explain?: boolean;
  className?: string;
}) {
  const reputation = useUserReputation(userId);

  return (
    <div className={cn("flex items-start gap-3 rounded-xl border bg-card p-4", className)}>
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
        <ShieldCheck className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 space-y-1">
        <p className="text-sm text-muted-foreground">Điểm uy tín</p>
        {reputation.isPending && userId ? (
          <div className="h-7 w-24 animate-pulse rounded bg-muted" />
        ) : reputation.data ? (
          <p className="flex flex-wrap items-center gap-2">
            <span className="text-2xl font-bold tabular-nums">{reputation.data.score}</span>
            {reputation.data.level ? <Badge variant="secondary">{reputationLevelLabel(reputation.data.level)}</Badge> : null}
          </p>
        ) : (
          <p className="text-sm font-medium">Chưa có điểm</p>
        )}
        {explain ? (
          <p className="text-xs text-muted-foreground">
            Tăng khi bạn hoàn tất nhận nuôi một bé, giảm mạnh khi trung tâm phải thu hồi bé. Báo &quot;không nuôi được nữa&quot;
            không bị trừ điểm.
            {reputation.data?.updatedAt ? ` Cập nhật ${formatDate(reputation.data.updatedAt)}.` : ""}
          </p>
        ) : null}
      </div>
    </div>
  );
}
