"use client";

import * as React from "react";
import { Flag } from "lucide-react";

import RequireAuth from "@/components/auth/RequireAuth";
import { clickableRowProps } from "@/components/common/admin/clickable-row";
import TitlePerPage from "@/components/common/admin/TitlePerPage";
import { PageControls } from "@/components/common/PageControl";
import { FLAG_REASON_LABEL } from "@/components/rescue-case/CaseModeration";
import { RescueCaseViewDetail } from "@/components/rescue-case/RescueCaseViewDetail";
import { Badge } from "@/components/ui/badge";
import { SYSTEM_ROLES } from "@/constants/roles";
import { useFlaggedCases } from "@/hooks/use-case-moderation";
import { useRescueCaseDetail } from "@/hooks/use-rescue-case";
import { apiErrorMessage } from "@/lib/api-error";
import { formatRelativeTime } from "@/lib/datetime";
import { speciesLabel } from "@/lib/pet-display";
import { RESCUE_STATUS_LABEL, rescueStatusBadge } from "@/lib/rescue-case-display";
import { cn } from "@/lib/utils";
import type { FlaggedRescueCase } from "@/types/rescue-case.type";

function FlaggedRow({ item, onOpen }: { item: FlaggedRescueCase; onOpen: () => void }) {
  const row = clickableRowProps(onOpen);
  const counts = [
    ["FALSE_REPORT", item.falseReportCount],
    ["ALREADY_HANDLED", item.alreadyHandledCount],
    ["DUPLICATE", item.duplicateCount],
  ] as const;
  return (
    <li
      {...row}
      aria-label={`Ca ${item.caseCode}, ${item.flagCount} người báo`}
      className={cn(row.className, "flex flex-wrap items-start gap-4 border-b px-4 py-4 last:border-0 hover:bg-muted/40")}
    >
      <div className="flex size-11 shrink-0 flex-col items-center justify-center rounded-xl bg-rose-50 text-rose-700">
        <span className="text-base font-bold leading-none">{item.flagCount}</span>
        <Flag className="mt-0.5 size-3" aria-hidden />
      </div>
      <div className="min-w-0 flex-1 space-y-1 text-sm">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-semibold">Ca {item.caseCode}</span>
          <span>{speciesLabel({ species: item.species })}</span>
          <Badge variant="outline" className={rescueStatusBadge(item.status)}>
            {RESCUE_STATUS_LABEL[item.status]}
          </Badge>
        </div>
        <p className="truncate text-muted-foreground">
          {item.locationText || "Chưa có địa chỉ"} · báo bởi {item.reporterName || "người dùng"}{" "}
          {formatRelativeTime(item.reportedAt)}
        </p>
        <div className="flex flex-wrap gap-1.5">
          {counts
            .filter(([, n]) => n > 0)
            .map(([reason, n]) => (
              <Badge key={reason} variant="outline" className="font-normal">
                {FLAG_REASON_LABEL[reason].label}: {n}
              </Badge>
            ))}
        </div>
      </div>
      <span className="text-xs text-muted-foreground">báo gần nhất {formatRelativeTime(item.lastFlaggedAt)}</span>
    </li>
  );
}

function FlaggedCases() {
  const [page, setPage] = React.useState(0);
  const [size, setSize] = React.useState(20);
  const flagged = useFlaggedCases(page, size);
  const [selected, setSelected] = React.useState<string | null>(null);
  const detail = useRescueCaseDetail(selected ?? undefined);
  const items = flagged.data?.content ?? [];

  return (
    <div className="space-y-5 p-4 md:p-6">
      <TitlePerPage
        title="Ca bị gắn cờ"
        description="Ca đang mở mà cộng đồng báo là sai, đã có người lo, hoặc trùng ca khác. Ca nhiều người báo nhất lên đầu. Mở ca để xem và đổi trạng thái."
      />

      {flagged.isPending ? (
        [...Array(3)].map((_, i) => <div key={i} className="h-20 animate-pulse rounded-xl bg-muted" />)
      ) : flagged.isError ? (
        <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
          {apiErrorMessage(flagged.error)}
        </p>
      ) : items.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed p-10 text-center">
          <Flag className="h-8 w-8 text-muted-foreground" aria-hidden />
          <div className="font-semibold">Không có ca nào bị gắn cờ</div>
          <p className="text-sm text-muted-foreground">Khi người dùng báo một ca không đúng, ca đó sẽ hiện ở đây.</p>
        </div>
      ) : (
        <ul className="rounded-xl border bg-card">
          {items.map((item) => (
            <FlaggedRow key={item.caseId} item={item} onOpen={() => setSelected(item.caseId)} />
          ))}
        </ul>
      )}

      {flagged.data && flagged.data.totalElements > 0 ? (
        <PageControls
          page={flagged.data.page}
          pageSize={flagged.data.size}
          totalPages={flagged.data.totalPages}
          totalItems={flagged.data.totalElements}
          onPageChange={setPage}
          onPageSizeChange={setSize}
        />
      ) : null}

      <RescueCaseViewDetail
        rescueCase={detail.data ?? null}
        open={!!selected}
        onOpenChange={(open) => !open && setSelected(null)}
      />
    </div>
  );
}

export default function FlaggedCasesPage() {
  return (
    <RequireAuth allowedSystemRoles={[SYSTEM_ROLES.ADMIN]}>
      <FlaggedCases />
    </RequireAuth>
  );
}
