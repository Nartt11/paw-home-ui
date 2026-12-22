"use client";

import * as React from "react";
import { CheckCircle2, Loader2, PhoneCall } from "lucide-react";
import { toast } from "sonner";

import {
  afterwordFor,
  FOLLOWUP_INTRO,
  FOLLOWUP_QUESTIONS,
  FollowupQuestionList,
  toFollowupAnswers,
  type Answers,
} from "@/components/followup/FollowupQuestions";
import { FollowupPhotoPicker, type FollowupPhoto } from "@/components/followup/FollowupPhotos";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useAnswerFollowup } from "@/hooks/use-followup";
import { apiErrorMessage } from "@/lib/api-error";
import { FOLLOWUP_MILESTONE_LABEL } from "@/lib/followup-display";
import type { Followup } from "@/types/followup.type";

/** Answer a check-in from the app, without the emailed link. */
export function FollowupAnswerDialog({
  applicationId,
  followup,
  petName,
  open,
  onOpenChange,
}: {
  applicationId: string;
  followup: Followup;
  petName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const answer = useAnswerFollowup(applicationId);
  const [answers, setAnswers] = React.useState<Answers>({});
  const [note, setNote] = React.useState("");
  const [photos, setPhotos] = React.useState<FollowupPhoto[]>([]);
  const [uploading, setUploading] = React.useState(false);
  const [sent, setSent] = React.useState<Answers | null>(null);
  const complete = FOLLOWUP_QUESTIONS.every((q) => answers[q.key]);

  const close = (next: boolean) => {
    if (!next) {
      setAnswers({});
      setNote("");
      setPhotos([]);
      setSent(null);
    }
    onOpenChange(next);
  };

  const submit = async () => {
    try {
      await answer.mutateAsync({
        followupId: followup.followupId,
        answers: toFollowupAnswers(answers, note, photos.map((photo) => photo.mediaId)),
      });
      setSent(answers);
    } catch (error) {
      toast.error(apiErrorMessage(error));
    }
  };

  const afterword = sent ? afterwordFor(sent) : null;

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{petName} dạo này thế nào?</DialogTitle>
          <DialogDescription>
            Hỏi thăm {FOLLOWUP_MILESTONE_LABEL[followup.milestone]?.toLowerCase() ?? ""}.{" "}
            {FOLLOWUP_INTRO[followup.milestone] ?? ""}
          </DialogDescription>
        </DialogHeader>

        {afterword ? (
          <div className={`space-y-2 rounded-2xl border p-4 ${afterword.tone}`} role="status">
            <p className="flex items-center gap-2 font-semibold">
              {afterword.urgent ? <PhoneCall className="size-5" aria-hidden /> : <CheckCircle2 className="size-5" aria-hidden />}
              {afterword.title}
            </p>
            <p className="text-sm">{afterword.text}</p>
          </div>
        ) : (
          <div className="max-h-[60vh] space-y-5 overflow-y-auto pr-1">
            <FollowupQuestionList
              idPrefix={`fu-${followup.followupId}`}
              questions={FOLLOWUP_QUESTIONS}
              answers={answers}
              onAnswer={(key, value) => setAnswers((prev) => ({ ...prev, [key]: value }))}
              note={note}
              onNote={setNote}
            />
            <FollowupPhotoPicker photos={photos} onChange={setPhotos} onUploadingChange={setUploading} />
          </div>
        )}

        <DialogFooter className="items-center gap-2">
          {afterword ? (
            <Button onClick={() => close(false)}>Đóng</Button>
          ) : (
            <>
              {!complete ? (
                <span className="mr-auto text-sm text-muted-foreground">Trả lời đủ {FOLLOWUP_QUESTIONS.length} câu để gửi.</span>
              ) : null}
              <Button variant="outline" onClick={() => close(false)} disabled={answer.isPending}>
                Để sau
              </Button>
              <Button onClick={submit} disabled={!complete || uploading || answer.isPending}>
                {answer.isPending ? <Loader2 className="animate-spin" aria-hidden /> : null}
                Gửi
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
