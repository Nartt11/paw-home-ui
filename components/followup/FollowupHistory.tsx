"use client";

import * as React from "react";
import Image from "next/image";
import { CheckCircle2, CircleDashed, CircleSlash, Clock, MessageCircleQuestion } from "lucide-react";

import { FollowupAnswerDialog } from "@/components/followup/FollowupAnswerDialog";
import { FOLLOWUP_QUESTIONS } from "@/components/followup/FollowupQuestions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useFollowupRequests, useFollowupTimeline } from "@/hooks/use-followup";
import { apiErrorMessage } from "@/lib/api-error";
import { formatDate } from "@/lib/datetime";
import {
  FOLLOWUP_ANSWER_SHORT_LABEL,
  FOLLOWUP_MILESTONE_LABEL,
  FOLLOWUP_SEVERITY_BADGE,
  FOLLOWUP_SEVERITY_LABEL,
  followupHandlingText,
  followupReasonLabel,
  isWorryingAnswer,
} from "@/lib/followup-display";
import type { Followup, FollowupHandling } from "@/types/followup.type";

/** Who is reading: the wording differs, the evidence does not. */
type Viewer = "adopter" | "organization";

/** Where one check-in stands, in words and an icon. */
function stateOf(followup: Followup, viewer: Viewer) {
  if (followup.respondedAt) {
    return { icon: CheckCircle2, tone: "text-emerald-700", text: `Đã trả lời ${formatDate(followup.respondedAt)}` };
  }
  switch (followup.status) {
    case "SENT":
      return {
        icon: MessageCircleQuestion,
        tone: "text-amber-700",
        text: `${viewer === "adopter" ? "Đang chờ bạn trả lời" : "Đang chờ người nuôi trả lời"}${
          followup.expiresAt ? `, hạn ${formatDate(followup.expiresAt)}` : ""
        }`,
      };
    case "EXPIRED":
      return { icon: CircleSlash, tone: "text-rose-700", text: "Đã qua hạn, không có trả lời" };
    case "CANCELLED":
      return { icon: CircleSlash, tone: "text-muted-foreground", text: "Đã tắt" };
    default:
      return { icon: Clock, tone: "text-muted-foreground", text: `Sẽ hỏi vào ${formatDate(followup.dueAt)}` };
  }
}

/** What the centre did about it: this is how the adopter knows the answer was read. */
function HandlingLine({ handling, viewer }: { handling: FollowupHandling; viewer: Viewer }) {
  return (
    <p className="rounded-lg bg-muted/60 px-3 py-2 text-sm">
      <span className="font-medium">Trung tâm: </span>
      {followupHandlingText(handling, viewer === "adopter")}
    </p>
  );
}

function AnsweredCheckIn({ followup, petName }: { followup: Followup; petName: string }) {
  const answers = followup.answers;
  const photos = followup.photoUrls ?? [];
  return (
    <>
      {answers ? (
        <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
          {FOLLOWUP_QUESTIONS.map((question) => {
            const value = answers[question.key as keyof typeof answers];
            if (value === undefined || value === null) return null;
            const label = question.options.find((option) => option.value === String(value))?.label ?? String(value);
            return (
              <div key={question.key} className="flex justify-between gap-3 border-b border-dashed py-1">
                <dt className="text-muted-foreground">{FOLLOWUP_ANSWER_SHORT_LABEL[question.key] ?? question.text}</dt>
                <dd className={isWorryingAnswer(question.key, String(value)) ? "text-right font-semibold text-amber-800" : "text-right font-medium"}>
                  {label}
                </dd>
              </div>
            );
          })}
        </dl>
      ) : null}
      {answers?.note ? <blockquote className="border-l-2 pl-3 text-sm italic">“{answers.note}”</blockquote> : null}
      {photos.length > 0 ? (
        <ul className="flex flex-wrap gap-2">
          {photos.map((url, index) => (
            <li key={url}>
              <a
                href={url}
                target="_blank"
                rel="noreferrer"
                className="relative block size-24 overflow-hidden rounded-lg border bg-muted transition hover:opacity-90"
              >
                <Image
                  src={url}
                  alt={`Ảnh ${index + 1} của ${petName}, ${FOLLOWUP_MILESTONE_LABEL[followup.milestone]?.toLowerCase() ?? ""}`}
                  fill
                  sizes="96px"
                  className="object-cover"
                  unoptimized
                />
              </a>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-xs text-muted-foreground">Lần này không gửi ảnh.</p>
      )}
    </>
  );
}

/**
 * Every check-in of an adoption: what was asked, what the adopter answered with which photos, and what the
 * centre did. The adopter answers the open one from here.
 */
export function FollowupHistory({ applicationId, petName, viewer }: { applicationId: string; petName: string; viewer: Viewer }) {
  const timelineQuery = useFollowupTimeline(applicationId);
  const requestsQuery = useFollowupRequests(applicationId);
  const [answering, setAnswering] = React.useState<Followup | null>(null);

  if (timelineQuery.isPending) return <p className="py-4 text-sm text-muted-foreground">Đang tải các lần hỏi thăm...</p>;
  if (timelineQuery.isError) {
    return (
      <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
        Không tải được các lần hỏi thăm. {apiErrorMessage(timelineQuery.error)}
        <Button variant="outline" size="sm" onClick={() => timelineQuery.refetch()}>
          Thử lại
        </Button>
      </div>
    );
  }

  const followups = timelineQuery.data ?? [];
  const requests = requestsQuery.data ?? [];
  const answered = followups.filter((followup) => followup.respondedAt).length;

  return (
    <div className="space-y-4">
      {followups.length === 0 ? (
        <p className="text-sm text-muted-foreground">Đơn này không có lịch hỏi thăm.</p>
      ) : (
        <>
          <p className="text-sm text-muted-foreground">
            Đã trả lời {answered}/{followups.length} lần hỏi thăm.
          </p>
          <ol className="space-y-0">
            {followups.map((followup, index) => {
              const state = stateOf(followup, viewer);
              const Icon = followup.status === "SCHEDULED" ? CircleDashed : state.icon;
              return (
                <li key={followup.followupId} className="relative flex gap-3 pb-5 last:pb-0">
                  {index < followups.length - 1 ? (
                    <span className="absolute left-[9px] top-6 h-[calc(100%-1.5rem)] w-px bg-border" aria-hidden />
                  ) : null}
                  <Icon className={`mt-0.5 size-5 shrink-0 ${state.tone}`} aria-hidden />
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="font-semibold">{FOLLOWUP_MILESTONE_LABEL[followup.milestone] ?? followup.milestone}</span>
                      <span className={`text-sm ${state.tone}`}>{state.text}</span>
                      {followup.severity ? (
                        <Badge variant="outline" className={FOLLOWUP_SEVERITY_BADGE[followup.severity]}>
                          {FOLLOWUP_SEVERITY_LABEL[followup.severity]}
                        </Badge>
                      ) : null}
                    </div>
                    {followup.respondedAt ? <AnsweredCheckIn followup={followup} petName={petName} /> : null}
                    {followup.handling ? <HandlingLine handling={followup.handling} viewer={viewer} /> : null}
                    {viewer === "adopter" && followup.status === "SENT" ? (
                      <Button size="sm" onClick={() => setAnswering(followup)}>
                        Trả lời ngay
                      </Button>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ol>
        </>
      )}

      {requests.length > 0 ? (
        <section className="space-y-2 border-t pt-4">
          <h5 className="text-sm font-semibold">{viewer === "adopter" ? "Yêu cầu bạn đã gửi" : "Yêu cầu người nuôi đã gửi"}</h5>
          <ul className="space-y-3">
            {requests.map((request) => (
              <li key={request.requestId} className="space-y-1.5 text-sm">
                <p>
                  <span className="font-medium">{request.reasons.map((reason) => followupReasonLabel(reason, viewer === "adopter")).join(" · ")}</span>
                  <span className="text-muted-foreground"> · {formatDate(request.createdAt)}</span>
                </p>
                {request.note ? <blockquote className="border-l-2 pl-3 italic">“{request.note}”</blockquote> : null}
                <HandlingLine handling={request.handling} viewer={viewer} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {answering ? (
        <FollowupAnswerDialog
          applicationId={applicationId}
          followup={answering}
          petName={petName}
          open
          onOpenChange={(open) => !open && setAnswering(null)}
        />
      ) : null}
    </div>
  );
}

/** The same history over another page, e.g. from a pet card or a piece of follow-up work. */
export function FollowupHistoryDialog({
  applicationId,
  petName,
  viewer,
  open,
  onOpenChange,
}: {
  applicationId: string;
  petName: string;
  viewer: Viewer;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Các lần hỏi thăm {petName}</DialogTitle>
          <DialogDescription>
            {viewer === "adopter"
              ? "Câu trả lời và ảnh bạn đã gửi, và trung tâm đã làm gì. Trả lời thật không bao giờ bị trừ điểm uy tín."
              : "Câu trả lời và ảnh người nuôi đã gửi sau khi đón bé."}
          </DialogDescription>
        </DialogHeader>
        <div className="max-h-[70vh] overflow-y-auto pr-1">
          {open ? <FollowupHistory applicationId={applicationId} petName={petName} viewer={viewer} /> : null}
        </div>
      </DialogContent>
    </Dialog>
  );
}
