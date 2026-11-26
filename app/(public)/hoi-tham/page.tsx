"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, HeartHandshake, Loader2, PhoneCall } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  afterwordFor,
  FollowupQuestionList,
  toFollowupAnswers,
  type Answers,
} from "@/components/followup/FollowupQuestions";
import { APP_ROUTES } from "@/constants/routes";
import { useFollowupForm, useRespondFollowup } from "@/hooks/use-followup";
import { apiErrorMessage } from "@/lib/api-error";
import { FOLLOWUP_MILESTONE_LABEL } from "@/lib/followup-display";

function FollowupCheckIn() {
  const token = useSearchParams().get("token") ?? undefined;
  const formQuery = useFollowupForm(token);
  const respondMutation = useRespondFollowup();
  const [answers, setAnswers] = React.useState<Answers>({});
  const [note, setNote] = React.useState("");
  const [sent, setSent] = React.useState<Answers | null>(null);

  const questions = formQuery.data?.questions ?? [];
  const complete = questions.length > 0 && questions.every((question) => answers[question.key]);

  const submit = async () => {
    if (!token) return;
    const body = toFollowupAnswers(answers, note);
    try {
      await respondMutation.mutateAsync({ token, answers: body });
      setSent(answers);
    } catch (error) {
      toast.error(apiErrorMessage(error));
    }
  };

  if (!token || formQuery.isError) {
    return (
      <div className="space-y-3 text-center">
        <h1 className="text-2xl font-bold">Đường dẫn đã hết hạn hoặc đã được dùng</h1>
        <p className="text-muted-foreground">
          Bạn có thể đăng nhập và xem lịch hỏi thăm trong “Hồ sơ nhận nuôi của tôi”, hoặc nhờ trung tâm tư vấn ở đó.
        </p>
        <Button asChild>
          <Link href={APP_ROUTES.MY_ADOPTIONS}>Mở hồ sơ nhận nuôi của tôi</Link>
        </Button>
      </div>
    );
  }

  if (formQuery.isPending) {
    return (
      <div className="flex items-center justify-center gap-2 py-20 text-muted-foreground">
        <Loader2 className="h-5 w-5 animate-spin" aria-hidden /> Đang mở phiếu hỏi thăm...
      </div>
    );
  }

  const form = formQuery.data;

  if (sent) {
    const afterword = afterwordFor(sent);
    return (
      <div className={`space-y-3 rounded-2xl border p-6 ${afterword.tone}`} role="status">
        <div className="flex items-center gap-2 text-lg font-semibold">
          {afterword.urgent ? <PhoneCall className="h-5 w-5" aria-hidden /> : <CheckCircle2 className="h-5 w-5" aria-hidden />}
          {afterword.title}
        </div>
        <p>{afterword.text}</p>
        <Button asChild variant="outline" className="bg-white">
          <Link href={APP_ROUTES.HOME}>Về trang chủ</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <div className="flex items-center gap-2 text-sm font-medium text-primary">
          <HeartHandshake className="h-4 w-4" aria-hidden /> Hỏi thăm {FOLLOWUP_MILESTONE_LABEL[form.milestone]?.toLowerCase() ?? ""}
        </div>
        <h1 className="text-2xl font-bold">{form.petName} dạo này thế nào?</h1>
        <p className="text-muted-foreground">{form.intro}</p>
      </div>

      <FollowupQuestionList
        questions={questions}
        answers={answers}
        onAnswer={(key, value) => setAnswers((prev) => ({ ...prev, [key]: value }))}
        note={note}
        onNote={setNote}
      />

      <div className="flex items-center gap-3">
        <Button onClick={submit} disabled={!complete || respondMutation.isPending} size="lg">
          {respondMutation.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
          Gửi
        </Button>
        {!complete ? <span className="text-sm text-muted-foreground">Trả lời đủ {questions.length} câu để gửi.</span> : null}
      </div>
    </div>
  );
}

export default function FollowupPage() {
  return (
    <div className="mx-auto w-full max-w-xl px-4 py-12">
      <React.Suspense fallback={null}>
        <FollowupCheckIn />
      </React.Suspense>
    </div>
  );
}
