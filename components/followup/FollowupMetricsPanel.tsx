"use client";

import { KpiCard } from "@/components/common/admin/KpiCard";
import { useFollowupMetrics } from "@/hooks/use-followup";
import { FOLLOWUP_MILESTONE_LABEL } from "@/lib/followup-display";

const pct = (rate: number | null | undefined) => (rate == null ? "—" : `${Math.round(rate * 100)}%`);

const OUTCOME_LABEL: Record<string, string> = {
  RETURNED_BY_ADOPTER: "Người nhận trả lại",
  RECLAIMED: "Trung tâm thu hồi",
  LOST: "Bé đi lạc",
  DECEASED: "Bé mất",
  REHOMED: "Chuyển nhà khác",
};

/**
 * Admin: how check-ins are going everywhere. Unanswered is never counted as fine, and nothing
 * here claims follow-up lowers returns: there is no control group.
 */
export function FollowupMetricsPanel() {
  const metrics = useFollowupMetrics();
  const m = metrics.data;

  return (
    <section className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="Việc đỏ" value={m?.alerts.red} tone="danger" />
        <KpiCard label="Việc vàng" value={m?.alerts.yellow} tone="warning" />
        <KpiCard label="Chưa xử lý xong" value={m?.alerts.unresolved} tone="warning" />
        <KpiCard
          label="Phút đến lần xử lý đầu (trung vị)"
          value={m ? (m.alerts.medianMinutesToFirstAction == null ? null : Math.round(m.alerts.medianMinutesToFirstAction)) : undefined}
          hint={m ? `Xử lý đúng hạn: ${pct(m.alerts.onTimeRate)}` : undefined}
        />
      </div>

      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full text-sm">
          <caption className="sr-only">Tỉ lệ trả lời hỏi thăm theo mốc</caption>
          <thead className="bg-muted/50 text-left text-xs text-muted-foreground">
            <tr>
              <th className="px-3 py-2 font-medium">Mốc</th>
              <th className="px-3 py-2 text-right font-medium">Đã hỏi</th>
              <th className="px-3 py-2 text-right font-medium">Đã trả lời</th>
              <th className="px-3 py-2 text-right font-medium">Không trả lời</th>
              <th className="px-3 py-2 text-right font-medium">Tỉ lệ trả lời</th>
              <th className="px-3 py-2 text-right font-medium">Còn nuôi bé</th>
            </tr>
          </thead>
          <tbody className="tabular-nums">
            {(m?.milestones ?? []).map((row) => (
              <tr key={row.milestone} className="border-t">
                <td className="px-3 py-2">{FOLLOWUP_MILESTONE_LABEL[row.milestone] ?? row.milestone}</td>
                <td className="px-3 py-2 text-right">{row.asked}</td>
                <td className="px-3 py-2 text-right">{row.responded}</td>
                <td className="px-3 py-2 text-right">{row.unanswered}</td>
                <td className="px-3 py-2 text-right">{pct(row.responseRate)}</td>
                <td className="px-3 py-2 text-right">{pct(row.stillHasPetRate)}</td>
              </tr>
            ))}
            {metrics.isPending ? (
              <tr>
                <td colSpan={6} className="px-3 py-4 text-center text-muted-foreground">
                  Đang tải...
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      {m && m.outcomes.length > 0 ? (
        <p className="text-sm text-muted-foreground">
          Kết thúc sau nhận nuôi:{" "}
          {m.outcomes.map((o) => `${OUTCOME_LABEL[o.outcomeType] ?? o.outcomeType} ${o.count}`).join(" · ")}
          {m.medianDaysToOutcome != null ? `. Trung vị ${Math.round(m.medianDaysToOutcome)} ngày sau khi đón bé.` : "."}
        </p>
      ) : null}
      <p className="text-xs text-muted-foreground">
        Không trả lời không được tính là ổn. Chưa có nhóm đối chứng, nên các số này không cho biết hỏi thăm có làm giảm trả bé hay không.
      </p>
    </section>
  );
}
