"use client";

import Link from "next/link";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { SCAM_RISK_LEVEL_LABEL, SCAM_SIGNAL_LABEL } from "@/constants/post-risk";
import { useScamRiskMetrics } from "@/hooks/use-post-risk";
import type { ScamRiskLevel, ScamSignalType } from "@/types/post-risk.type";

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-lg border p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-xl font-semibold tabular-nums">{value}</p>
      {hint ? <p className="text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

/** How the scam check does in production: flags per level and how often admins agreed with a flag. */
export function ScamRiskMetricsCard() {
  const query = useScamRiskMetrics();
  const m = query.data;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Phát hiện lừa đảo</CardTitle>
        <CardDescription>
          Mỗi bài được chấm từ luật trên chữ, AI đọc bài, ảnh trùng và lịch sử tài khoản. Độ chính xác thực tế là tỉ lệ bài bị gắn cờ mà quản trị viên xác nhận là lừa đảo.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {query.isPending ? (
          <Skeleton className="h-24 w-full" />
        ) : !m ? (
          <p className="text-sm text-muted-foreground">Không tải được số liệu.</p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <Stat label="Bài đã đánh giá" value={m.assessed.toLocaleString("vi-VN")} />
              <Stat
                label="Chờ xử lý"
                value={m.awaitingReview.toLocaleString("vi-VN")}
                hint="mức trung bình và cao"
              />
              <Stat label="Có lời nhắc chuyển tiền" value={m.withPaymentNotice.toLocaleString("vi-VN")} />
              <Stat
                label="Độ chính xác thực tế"
                value={m.reviewedPrecision === null ? "–" : `${Math.round(m.reviewedPrecision * 100)}%`}
                hint={`${m.confirmed} xác nhận · ${m.cleared} gỡ cảnh báo`}
              />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <p className="mb-2 text-sm font-medium">Theo mức rủi ro</p>
                <ul className="space-y-1 text-sm">
                  {(["HIGH", "MEDIUM", "LOW"] as ScamRiskLevel[]).map((level) => (
                    <li key={level} className="flex justify-between">
                      <span>{SCAM_RISK_LEVEL_LABEL[level]}</span>
                      <span className="tabular-nums">{(m.byLevel[level] ?? 0).toLocaleString("vi-VN")}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <p className="mb-2 text-sm font-medium">Dấu hiệu hay gặp</p>
                {Object.keys(m.bySignal).length === 0 ? (
                  <p className="text-sm text-muted-foreground">Chưa có.</p>
                ) : (
                  <ul className="space-y-1 text-sm">
                    {(Object.entries(m.bySignal) as [ScamSignalType, number][]).slice(0, 6).map(([type, count]) => (
                      <li key={type} className="flex justify-between gap-2">
                        <span>{SCAM_SIGNAL_LABEL[type] ?? type}</span>
                        <span className="tabular-nums">{count.toLocaleString("vi-VN")}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
            <Link href="/quan-ly-bai-dang?risk=1" className="text-sm font-medium text-primary hover:underline">
              Mở hàng chờ bài nghi lừa đảo
            </Link>
          </>
        )}
      </CardContent>
    </Card>
  );
}
