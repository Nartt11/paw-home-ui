"use client";

import * as React from "react";
import Image from "next/image";
import { Check, Loader2, MapPin, Search, Siren, X } from "lucide-react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useCaseMatches, useConvertToRescue, useDecideCaseMatch } from "@/hooks/use-lost-found";
import { apiErrorMessage } from "@/lib/api-error";
import { HOLDING_STATUS_LABEL, RESCUE_CASE_TYPE_LABEL } from "@/lib/rescue-case-display";
import { formatRelativeTime } from "@/lib/datetime";
import type { CaseMatch, RescueCase } from "@/types/rescue-case.type";

function distance(meters: number) {
  return meters < 1000 ? `${meters} m` : `${(meters / 1000).toFixed(1)} km`;
}

/**
 * For lost and found cases: the cases that may be the same animal, and what the viewer can do.
 * The owner of a lost pet confirms or rejects each one; a found animal that needs help can turn
 * into a rescue case.
 */
export function CaseMatchesPanel({
  rescueCase,
  isReporter,
  canHandle,
  open,
}: {
  rescueCase: RescueCase;
  isReporter: boolean;
  canHandle: boolean;
  open: boolean;
}) {
  const type = rescueCase.caseType;
  const isOpenCase = rescueCase.status === "REPORTED" || rescueCase.status === "IN_PROGRESS";
  const allowed = (type === "LOST" || type === "FOUND") && (isReporter || canHandle);
  const matches = useCaseMatches(rescueCase.caseId, open && allowed);
  const decide = useDecideCaseMatch();
  const convert = useConvertToRescue();
  const [confirming, setConfirming] = React.useState<CaseMatch | null>(null);
  const [converting, setConverting] = React.useState(false);

  if (!allowed) return null;

  const ownerDecides = type === "LOST" && isReporter && isOpenCase;
  const items = (matches.data ?? []).filter((m) => m.status !== "REJECTED");

  const reject = async (m: CaseMatch) => {
    try {
      await decide.mutateAsync({ caseId: rescueCase.caseId, suggestionId: m.suggestionId, confirm: false });
      toast.success("Đã bỏ gợi ý này.");
    } catch (error) {
      toast.error(apiErrorMessage(error));
    }
  };

  return (
    <section className="space-y-3">
      <h3 className="flex items-center gap-2 text-sm font-semibold">
        <Search className="h-4 w-4 text-primary" aria-hidden />
        {type === "LOST" ? "Có thể là bé nhà bạn" : "Có thể là thú nhà ai đó đang tìm"}
      </h3>
      <p className="text-xs text-muted-foreground">
        Hệ thống so loài, màu lông, dấu hiệu riêng, khoảng cách và thời gian với các ca được báo gần đó. Điểm càng
        cao càng giống, nhưng chỉ bạn nhận ra được bé.
      </p>

      {matches.isPending ? (
        <div className="h-24 animate-pulse rounded-xl bg-muted" aria-busy="true" />
      ) : matches.isError ? (
        <p className="text-sm text-muted-foreground">Không tải được gợi ý lúc này.</p>
      ) : items.length === 0 ? (
        <p className="rounded-xl border border-dashed p-4 text-sm text-muted-foreground">
          Chưa có ca nào giống. Hệ thống sẽ báo bạn khi có ca mới được báo gần đó.
        </p>
      ) : (
        <ul className="space-y-3">
          {items.map((m) => (
            <li key={m.suggestionId} className="flex gap-3 rounded-xl border p-3">
              <div className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-muted">
                {m.otherCase.firstImageUrl ? (
                  <Image src={m.otherCase.firstImageUrl} alt="" fill sizes="80px" className="object-cover" />
                ) : null}
              </div>
              <div className="min-w-0 flex-1 space-y-1 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold">Ca {m.otherCase.caseCode}</span>
                  <Badge variant="outline">{RESCUE_CASE_TYPE_LABEL[m.otherCase.caseType]}</Badge>
                  <Badge className="bg-primary/10 text-primary">Giống {m.score}/100</Badge>
                  {m.status === "CONFIRMED" ? <Badge className="bg-emerald-50 text-emerald-700">Đã xác nhận</Badge> : null}
                </div>
                <p className="flex items-center gap-1 text-xs text-muted-foreground">
                  <MapPin className="h-3 w-3" aria-hidden /> cách {distance(m.distanceMeters)}
                  {m.otherCase.reportedAt ? ` · báo ${formatRelativeTime(m.otherCase.reportedAt)}` : ""}
                  {m.otherCase.reporterName ? ` · ${m.otherCase.reporterName}` : ""}
                </p>
                {m.otherCase.holdingStatus ? (
                  <p className="text-xs">{HOLDING_STATUS_LABEL[m.otherCase.holdingStatus]}</p>
                ) : null}
                <ul className="list-disc space-y-0.5 pl-4 text-xs text-muted-foreground">
                  {m.reasons.map((r) => (
                    <li key={r}>{r}</li>
                  ))}
                </ul>
                {ownerDecides && m.status === "PENDING" ? (
                  <div className="flex flex-wrap gap-2 pt-1">
                    <Button size="sm" onClick={() => setConfirming(m)} disabled={decide.isPending}>
                      <Check aria-hidden /> Đúng bé nhà tôi
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => reject(m)} disabled={decide.isPending}>
                      <X aria-hidden /> Không phải
                    </Button>
                  </div>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}

      {type === "FOUND" && isOpenCase ? (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
          <span>Bé bị thương hoặc bạn không giữ được bé?</span>
          <Button size="sm" variant="outline" onClick={() => setConverting(true)} disabled={convert.isPending}>
            <Siren aria-hidden /> Chuyển thành ca cứu hộ
          </Button>
        </div>
      ) : null}

      <ConfirmDialog
        open={!!confirming}
        onOpenChange={(o) => !o && setConfirming(null)}
        title="Đây là bé nhà bạn?"
        description={`Ca của bạn và ca ${confirming?.otherCase.caseCode ?? ""} sẽ đóng là "đã đoàn tụ", và hai bên thấy cách liên hệ với nhau. Hãy chắc bạn đã nhận ra bé qua ảnh hoặc dấu hiệu riêng.`}
        confirmText="Đúng, đây là bé nhà tôi"
        confirming={decide.isPending}
        onConfirm={async () => {
          if (!confirming) return;
          try {
            await decide.mutateAsync({ caseId: rescueCase.caseId, suggestionId: confirming.suggestionId, confirm: true });
            toast.success("Chúc mừng bạn đã tìm lại bé!");
            setConfirming(null);
          } catch (error) {
            toast.error(apiErrorMessage(error));
          }
        }}
      />
      <ConfirmDialog
        open={converting}
        onOpenChange={setConverting}
        title="Chuyển thành ca cứu hộ?"
        description="Ca sẽ hiện trên bản đồ và hàng chờ cứu hộ để người gần đó và các trạm đến giúp. Không chuyển ngược lại được."
        confirmText="Chuyển thành ca cứu hộ"
        confirming={convert.isPending}
        onConfirm={async () => {
          try {
            await convert.mutateAsync({ caseId: rescueCase.caseId, priority: "HIGH" });
            toast.success("Đã chuyển thành ca cứu hộ.");
            setConverting(false);
          } catch (error) {
            toast.error(apiErrorMessage(error));
          }
        }}
      />
      {decide.isPending || convert.isPending ? <Loader2 className="sr-only" aria-label="Đang xử lý" /> : null}
    </section>
  );
}
