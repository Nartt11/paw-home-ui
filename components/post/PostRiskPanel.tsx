"use client";

import * as React from "react";
import { RefreshCwIcon, ShieldAlertIcon, ShieldCheckIcon, ShieldXIcon } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import {
  SCAM_RISK_LEVEL_CLASS,
  SCAM_RISK_LEVEL_LABEL,
  SCAM_SIGNAL_LABEL,
  SCAM_SIGNAL_SOURCE_LABEL,
} from "@/constants/post-risk";
import { useReviewPostRisk } from "@/hooks/use-post-risk";
import { formatDateTime } from "@/lib/datetime";
import { cn } from "@/lib/utils";
import type { PostRisk, ScamReviewStatus } from "@/types/post-risk.type";

export function ScamLevelBadge({ level, score }: { level: PostRisk["level"]; score?: number }) {
  return (
    <Badge variant="outline" className={cn("border-transparent font-medium", SCAM_RISK_LEVEL_CLASS[level])}>
      Rủi ro {SCAM_RISK_LEVEL_LABEL[level].toLowerCase()}
      {score !== undefined ? ` · ${Math.round(score * 100)}%` : null}
    </Badge>
  );
}

const DECISION: Record<ScamReviewStatus, { title: string; description: string; confirm: string; done: string }> = {
  CLEARED: {
    title: "Gỡ cảnh báo cho bài này?",
    description: "Bài không phải lừa đảo: lời nhắc chuyển tiền bị ẩn và bài rời hàng chờ. Nếu tác giả sửa bài, hệ thống sẽ đánh giá lại.",
    confirm: "Gỡ cảnh báo",
    done: "Đã gỡ cảnh báo",
  },
  CONFIRMED: {
    title: "Xác nhận bài lừa đảo?",
    description: "Bài sẽ bị gỡ khỏi bảng tin và tác giả nhận thông báo kèm ghi chú của bạn. Hãy chắc chắn trước khi xác nhận.",
    confirm: "Xác nhận và gỡ bài",
    done: "Đã gỡ bài lừa đảo",
  },
};

/**
 * Scam risk of one post as an admin reviews it: the level, every signal with the author's own words
 * as evidence, and the two decisions (clear the warning, or confirm and remove the post).
 */
export function PostRiskPanel({ risk, loading, compact }: { risk?: PostRisk | null; loading?: boolean; compact?: boolean }) {
  const { review, reassess } = useReviewPostRisk();
  const [decision, setDecision] = React.useState<ScamReviewStatus | null>(null);
  const [note, setNote] = React.useState("");

  if (loading) return <Skeleton className="h-24 w-full" />;
  if (!risk) return <p className="text-sm text-muted-foreground">Chưa đánh giá.</p>;

  const decide = async () => {
    if (!decision) return;
    try {
      await review.mutateAsync({ postId: risk.postId, payload: { status: decision, note: note.trim() || undefined } });
      toast.success(DECISION[decision].done);
      setDecision(null);
      setNote("");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Không thể lưu quyết định");
    }
  };

  const undecided = !risk.reviewStatus;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <ScamLevelBadge level={risk.level} score={risk.score} />
        {risk.paymentNotice ? (
          <Badge variant="outline" className="font-normal">Người đọc thấy lời nhắc chuyển tiền</Badge>
        ) : null}
        {risk.reviewStatus === "CLEARED" ? (
          <Badge variant="outline" className="border-transparent bg-emerald-100 font-normal text-emerald-800">
            <ShieldCheckIcon aria-hidden /> Đã gỡ cảnh báo
          </Badge>
        ) : null}
        {risk.reviewStatus === "CONFIRMED" ? (
          <Badge variant="outline" className="border-transparent bg-red-100 font-normal text-red-800">
            <ShieldXIcon aria-hidden /> Đã xác nhận lừa đảo
          </Badge>
        ) : null}
      </div>

      {risk.signals.length === 0 ? (
        <p className="text-sm text-muted-foreground">Không thấy dấu hiệu lừa đảo nào.</p>
      ) : (
        <ul className="space-y-2">
          {risk.signals.map((signal) => (
            <li key={`${signal.type}-${signal.source}`} className="rounded-md border bg-muted/30 px-3 py-2 text-sm">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="font-medium">{SCAM_SIGNAL_LABEL[signal.type]}</span>
                <span className="text-xs text-muted-foreground">
                  {SCAM_SIGNAL_SOURCE_LABEL[signal.source]} · trọng số {signal.weight}
                </span>
              </div>
              {signal.evidence && !compact ? (
                <blockquote className="mt-1 border-l-2 border-amber-400 pl-2 text-muted-foreground">
                  {signal.evidence}
                </blockquote>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      {risk.reviewStatus ? (
        <p className="text-xs text-muted-foreground">
          Quyết định lúc {formatDateTime(risk.reviewedAt)}
          {risk.reviewNote ? ` · Ghi chú: ${risk.reviewNote}` : ""}
        </p>
      ) : (
        <p className="text-xs text-muted-foreground">Đánh giá lúc {formatDateTime(risk.assessedAt)}</p>
      )}

      <div className="flex flex-wrap gap-2">
        {undecided && risk.signals.length > 0 ? (
          <>
            <Button size="sm" variant="outline" onClick={() => setDecision("CLEARED")}>
              <ShieldCheckIcon /> Gỡ cảnh báo
            </Button>
            <Button size="sm" variant="destructive" onClick={() => setDecision("CONFIRMED")} disabled={risk.postDeleted}>
              <ShieldAlertIcon /> Xác nhận lừa đảo
            </Button>
          </>
        ) : null}
        {!risk.postDeleted ? (
          <Button
            size="sm"
            variant="ghost"
            disabled={reassess.isPending}
            onClick={() =>
              reassess.mutate(risk.postId, {
                onSuccess: () => toast.success("Đã đánh giá lại"),
                onError: () => toast.error("Không thể đánh giá lại"),
              })
            }
          >
            <RefreshCwIcon className={cn(reassess.isPending && "animate-spin")} /> Đánh giá lại
          </Button>
        ) : null}
      </div>

      <Dialog open={!!decision} onOpenChange={(open) => !open && setDecision(null)}>
        <DialogContent>
          {decision ? (
            <>
              <DialogHeader>
                <DialogTitle>{DECISION[decision].title}</DialogTitle>
                <DialogDescription>{DECISION[decision].description}</DialogDescription>
              </DialogHeader>
              <label className="space-y-1 text-sm">
                <span className="font-medium">Ghi chú {decision === "CONFIRMED" ? "(gửi kèm thông báo cho tác giả)" : "(tuỳ chọn)"}</span>
                <Textarea
                  value={note}
                  maxLength={500}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder={decision === "CONFIRMED" ? "Ví dụ: đã gọi xác minh, ảnh lấy từ bài của trạm khác" : "Ví dụ: trạm đã xác minh, sao kê công khai"}
                />
              </label>
              <DialogFooter>
                <Button variant="outline" onClick={() => setDecision(null)}>Huỷ</Button>
                <Button
                  variant={decision === "CONFIRMED" ? "destructive" : "default"}
                  disabled={review.isPending}
                  onClick={decide}
                >
                  {DECISION[decision].confirm}
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
