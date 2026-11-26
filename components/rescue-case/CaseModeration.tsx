"use client";

import * as React from "react";
import { Flag, Loader2, Sparkles } from "lucide-react";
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
import { Textarea } from "@/components/ui/textarea";
import { useCaseTriage, useFlagCase, useWithdrawFlag } from "@/hooks/use-case-moderation";
import { apiErrorMessage } from "@/lib/api-error";
import { formatDateTime } from "@/lib/datetime";
import { rescuePriorityBadge, rescuePriorityLabel } from "@/lib/rescue-case-display";
import type { CaseFlagReason, RescueCase } from "@/types/rescue-case.type";

export const FLAG_REASON_LABEL: Record<CaseFlagReason, { label: string; hint: string }> = {
  FALSE_REPORT: { label: "Thông tin sai", hint: "Không có bé nào ở đó, hoặc mô tả không đúng." },
  ALREADY_HANDLED: { label: "Đã có người lo", hint: "Bé đã được đưa đi hoặc đã an toàn." },
  DUPLICATE: { label: "Trùng ca khác", hint: "Cùng một bé đã được báo ở ca khác." },
};

export const MISSING_FIELD_LABEL: Record<string, string> = {
  PHOTO: "Thiếu ảnh",
  DESCRIPTION: "Mô tả quá ngắn",
  SPECIES: "Chưa rõ loài",
  LOCATION: "Vị trí chưa rõ",
};

/**
 * Lets anyone but the reporter say an open case needs no more help. Many flags bring it to an
 * admin; one flag never closes a case.
 */
export function CaseFlagButton({ rescueCase }: { rescueCase: RescueCase }) {
  const flag = useFlagCase();
  const withdraw = useWithdrawFlag();
  const [open, setOpen] = React.useState(false);
  const [reason, setReason] = React.useState<CaseFlagReason>("FALSE_REPORT");
  const [note, setNote] = React.useState("");

  if (rescueCase.viewerHasFlagged) {
    return (
      <Button
        variant="ghost"
        className="text-muted-foreground"
        disabled={withdraw.isPending}
        onClick={async () => {
          try {
            await withdraw.mutateAsync(rescueCase.caseId);
            toast.success("Đã rút lại báo cáo của bạn.");
          } catch (error) {
            toast.error(apiErrorMessage(error));
          }
        }}
      >
        <Flag aria-hidden /> Bạn đã báo ca này · Rút lại
      </Button>
    );
  }

  return (
    <>
      <Button variant="ghost" className="text-muted-foreground" onClick={() => setOpen(true)}>
        <Flag aria-hidden /> Báo ca không đúng
      </Button>
      <Dialog open={open} onOpenChange={(o) => !flag.isPending && setOpen(o)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Ca này có gì không đúng?</DialogTitle>
            <DialogDescription>
              Báo của bạn giúp mọi người không mất công đến một ca không còn cần giúp. Khi nhiều người cùng báo, quản trị
              viên sẽ xem lại.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2" role="radiogroup" aria-label="Lý do">
            {(Object.keys(FLAG_REASON_LABEL) as CaseFlagReason[]).map((r) => (
              <button
                key={r}
                type="button"
                role="radio"
                aria-checked={reason === r}
                onClick={() => setReason(r)}
                className={`w-full rounded-lg border p-3 text-left text-sm transition ${
                  reason === r ? "border-primary bg-primary/5 ring-1 ring-primary" : "hover:bg-muted"
                }`}
              >
                <span className="block font-medium">{FLAG_REASON_LABEL[r].label}</span>
                <span className="block text-xs text-muted-foreground">{FLAG_REASON_LABEL[r].hint}</span>
              </button>
            ))}
          </div>
          <Textarea
            rows={2}
            maxLength={500}
            placeholder="Thêm chi tiết nếu có (không bắt buộc)"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={flag.isPending}>
              Huỷ
            </Button>
            <Button
              disabled={flag.isPending}
              onClick={async () => {
                try {
                  await flag.mutateAsync({ caseId: rescueCase.caseId, reason, note });
                  toast.success("Cảm ơn bạn đã báo.");
                  setOpen(false);
                  setNote("");
                } catch (error) {
                  toast.error(apiErrorMessage(error));
                }
              }}
            >
              {flag.isPending ? <Loader2 className="animate-spin" aria-hidden /> : null}
              Gửi báo cáo
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

/** What the AI made of the report, for whoever handles the case. */
export function CaseTriagePanel({ caseId, open }: { caseId: string; open: boolean }) {
  const triage = useCaseTriage(caseId, open);
  const t = triage.data;
  if (!t || t.status === "NOT_STARTED") return null;

  const raised = t.aiUrgency && t.reporterPriority && t.effectivePriority !== t.reporterPriority;

  return (
    <section className="space-y-2 rounded-xl border border-violet-200 bg-violet-50/60 p-4 text-sm">
      <h3 className="flex flex-wrap items-center gap-2 font-semibold">
        <Sparkles className="h-4 w-4 text-violet-600" aria-hidden /> AI đọc ca này
        {t.status === "PENDING" ? <Badge variant="outline">Đang đọc...</Badge> : null}
        {t.status === "FAILED" ? <Badge variant="destructive">Chưa đọc được</Badge> : null}
      </h3>
      {t.status === "ANALYZED" ? (
        <>
          <div className="flex flex-wrap items-center gap-2">
            {t.effectivePriority ? (
              <Badge variant="outline" className={rescuePriorityBadge(t.effectivePriority)}>
                {rescuePriorityLabel(t.effectivePriority)}
              </Badge>
            ) : null}
            {raised ? (
              <span className="text-xs text-violet-800">
                Người báo chọn {rescuePriorityLabel(t.reporterPriority!)}, AI nâng lên vì mô tả có dấu hiệu nguy cấp.
              </span>
            ) : null}
            {t.needsRescue === false ? <Badge variant="outline">Có thể không cần cứu</Badge> : null}
          </div>
          {t.conditionSummary ? <p>{t.conditionSummary}</p> : null}
          {t.missingFields?.length ? (
            <div className="flex flex-wrap items-center gap-1">
              <span className="text-xs text-muted-foreground">Còn thiếu:</span>
              {t.missingFields.map((f) => (
                <Badge key={f} variant="outline" className="text-xs font-normal">
                  {MISSING_FIELD_LABEL[f] ?? f}
                </Badge>
              ))}
            </div>
          ) : null}
          {t.analyzedAt ? (
            <p className="text-xs text-muted-foreground">
              {formatDateTime(t.analyzedAt)}
              {t.model ? ` · ${t.model}` : ""}
            </p>
          ) : null}
        </>
      ) : null}
    </section>
  );
}
