"use client";

import * as React from "react";
import { ShieldCheckIcon } from "lucide-react";

import { PageControls } from "@/components/common/PageControl";
import { PostRiskPanel } from "@/components/post/PostRiskPanel";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { usePostRiskList } from "@/hooks/use-post-risk";
import { formatDateTime } from "@/lib/datetime";
import { cn } from "@/lib/utils";

/**
 * Posts the system flagged as possible scams (MEDIUM and HIGH), highest risk first. The system never
 * removes a post: an admin reads the evidence and clears the warning or confirms the scam.
 */
export function ScamReviewQueue({ onOpen }: { onOpen?: (postId: string) => void }) {
  const [reviewed, setReviewed] = React.useState(false);
  const [page, setPage] = React.useState(0);
  const [size, setSize] = React.useState(10);
  const query = usePostRiskList({ reviewed, page, size });
  const data = query.data;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {[
          { value: false, label: "Chờ xử lý" },
          { value: true, label: "Đã xử lý" },
        ].map((option) => (
          <Button
            key={String(option.value)}
            size="sm"
            variant="outline"
            aria-pressed={reviewed === option.value}
            onClick={() => {
              setReviewed(option.value);
              setPage(0);
            }}
            className={cn("rounded-full", reviewed === option.value && "border-primary bg-primary/10 text-primary")}
          >
            {option.label}
          </Button>
        ))}
        <span className="text-sm text-muted-foreground" aria-live="polite">
          {data ? `${data.totalElements.toLocaleString("vi-VN")} bài` : " "}
        </span>
      </div>

      <p className="text-xs text-muted-foreground">
        Hệ thống chỉ gắn cờ (luật trên chữ, AI đọc bài, ảnh trùng, lịch sử tài khoản); không tự gỡ bài. Thành viên trung tâm đã duyệt được giảm một nửa rủi ro.
      </p>

      {query.isPending ? (
        <div className="space-y-3">
          <Skeleton className="h-40 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      ) : !data || data.content.length === 0 ? (
        <div className="flex flex-col items-center gap-2 rounded-lg border border-dashed py-10 text-center">
          <ShieldCheckIcon className="size-8 text-emerald-600" aria-hidden />
          <p className="font-medium">{reviewed ? "Chưa có quyết định nào" : "Không có bài nào chờ xử lý"}</p>
          <p className="text-sm text-muted-foreground">
            {reviewed ? "Các bài đã gỡ cảnh báo hoặc xác nhận lừa đảo sẽ ở đây." : "Bài nghi lừa đảo mức trung bình và cao sẽ xuất hiện tại đây."}
          </p>
        </div>
      ) : (
        <ul className={cn("space-y-3", query.isFetching && "opacity-70")}>
          {data.content.map((risk) => (
            <li key={risk.postId} className="rounded-lg border bg-card p-4 shadow-xs">
              <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2 text-sm">
                <span className="font-medium">{risk.authorName}</span>
                <span className="text-xs text-muted-foreground">
                  Đăng {formatDateTime(risk.postCreatedAt)}
                  {risk.postDeleted ? " · đã gỡ" : ""}
                </span>
              </div>
              <p className="mb-3 line-clamp-4 whitespace-pre-line break-words text-sm">{risk.content}</p>
              {risk.imageUrls.length > 0 ? (
                <div className="mb-3 flex gap-2">
                  {risk.imageUrls.slice(0, 4).map((url) => (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img key={url} src={url} alt="" className="size-16 rounded-md object-cover" />
                  ))}
                </div>
              ) : null}
              <PostRiskPanel risk={risk} />
              {onOpen && !risk.postDeleted ? (
                <Button variant="link" size="sm" className="mt-1 px-0" onClick={() => onOpen(risk.postId)}>
                  Xem bài và bình luận
                </Button>
              ) : null}
            </li>
          ))}
        </ul>
      )}

      <PageControls
        page={data?.page ?? page}
        pageSize={data?.size ?? size}
        totalPages={data?.totalPages ?? 1}
        totalItems={data?.totalElements ?? 0}
        onPageChange={setPage}
        onPageSizeChange={(value) => {
          setSize(value);
          setPage(0);
        }}
      />
    </div>
  );
}
