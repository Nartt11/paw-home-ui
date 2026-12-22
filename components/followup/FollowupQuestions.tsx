"use client";

import * as React from "react";

import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { FollowupAnswers, FollowupForm } from "@/types/followup.type";

export type Answers = Record<string, string>;
export type FollowupQuestion = FollowupForm["questions"][number];

/**
 * The same five questions at every milestone, as the backend asks them by email (FollowupQueryUseCase),
 * so an answer in the app and one by email can be compared.
 */
export const FOLLOWUP_QUESTIONS: FollowupQuestion[] = [
  { key: "stillHasPet", text: "Bé còn ở với bạn không?", options: [{ value: "true", label: "Có" }, { value: "false", label: "Không" }] },
  {
    key: "wellbeing",
    text: "Bé ăn, ngủ, đi vệ sinh thế nào?",
    options: [
      { value: "NORMAL", label: "Bình thường" },
      { value: "WORRIED", label: "Hơi lo" },
      { value: "ALARMING", label: "Đáng lo" },
    ],
  },
  {
    key: "fear",
    text: "Bé có sợ hãi, cắn phá, hoặc khó ở một mình không?",
    options: [
      { value: "NONE", label: "Không" },
      { value: "SOME", label: "Một chút" },
      { value: "MUCH", label: "Nhiều" },
    ],
  },
  {
    key: "incident",
    text: "Có sự cố cắn hay tấn công người hoặc vật nuôi không?",
    options: [
      { value: "NONE", label: "Không" },
      { value: "NO_INJURY", label: "Có, không bị thương" },
      { value: "INJURY", label: "Có, bị thương" },
    ],
  },
  {
    key: "support",
    text: "Bạn có cần hỗ trợ không?",
    options: [
      { value: "NONE", label: "Không" },
      { value: "ADVICE", label: "Muốn được tư vấn" },
      { value: "CONSIDERING_RETURN", label: "Đang cân nhắc không nuôi nữa" },
    ],
  },
];

export const FOLLOWUP_INTRO: Record<string, string> = {
  DAY_2: "Những ngày đầu thường là lúc khó nhất: nhiều bé cần thời gian để làm quen, và điều đó hoàn toàn bình thường.",
  WEEK_2: "Hai tuần rồi. Bé đã đi khám thú y chưa? Nếu chưa, đây là lúc nên đi.",
  MONTH_3: "Ba tháng rồi. Chúng mình muốn biết bé và bạn đã quen nhau đến đâu.",
  MONTH_6: "Nửa năm rồi. Cảm ơn bạn đã cho bé một mái nhà.",
};

export function toFollowupAnswers(answers: Answers, note: string, mediaIds: string[] = []): FollowupAnswers {
  return {
    stillHasPet: answers.stillHasPet === undefined ? undefined : answers.stillHasPet === "true",
    wellbeing: answers.wellbeing as FollowupAnswers["wellbeing"],
    fear: answers.fear as FollowupAnswers["fear"],
    incident: answers.incident as FollowupAnswers["incident"],
    support: answers.support as FollowupAnswers["support"],
    note: note.trim() || undefined,
    mediaIds: mediaIds.length > 0 ? mediaIds : undefined,
  };
}

/** What the adopter sees after sending, chosen from their own answers (the backend decides the alert). */
export function afterwordFor(answers: Answers) {
  const urgent =
    answers.stillHasPet === "false" ||
    answers.wellbeing === "ALARMING" ||
    answers.incident === "INJURY" ||
    answers.support === "CONSIDERING_RETURN";
  const worried =
    answers.wellbeing === "WORRIED" || answers.fear === "MUCH" || answers.incident === "NO_INJURY" || answers.support === "ADVICE";
  if (urgent) {
    return {
      urgent: true,
      tone: "border-red-200 bg-red-50 text-red-900",
      title: "Trung tâm sẽ liên hệ với bạn sớm",
      text: "Cảm ơn bạn đã nói thật. Nếu bé có dấu hiệu sức khoẻ đáng lo, hãy đưa bé đi khám thú y ngay, đừng chờ.",
    };
  }
  if (worried) {
    return {
      urgent: true,
      tone: "border-amber-200 bg-amber-50 text-amber-900",
      title: "Cảm ơn bạn, trung tâm sẽ gọi để tư vấn",
      text: "Phần lớn bé cần 2–3 tuần để quen nhà mới. Cho bé một góc yên tĩnh, giữ giờ ăn cố định và đừng ép bé lại gần.",
    };
  }
  return {
    urgent: false,
    tone: "border-emerald-200 bg-emerald-50 text-emerald-900",
    title: "Thật vui khi bé ổn",
    text: "Cảm ơn bạn đã dành thời gian. Nhớ lịch tiêm phòng và tẩy giun định kỳ cho bé nhé.",
  };
}

/** The questions as rows of choices, plus a free note. Controlled by the caller. */
export function FollowupQuestionList({
  questions,
  answers,
  onAnswer,
  note,
  onNote,
  idPrefix = "followup",
}: {
  questions: FollowupQuestion[];
  answers: Answers;
  onAnswer: (key: string, value: string) => void;
  note: string;
  onNote: (note: string) => void;
  idPrefix?: string;
}) {
  return (
    <div className="space-y-5">
      {questions.map((question) => (
        <fieldset key={question.key} className="space-y-2">
          <legend className="font-medium">{question.text}</legend>
          <div className="flex flex-wrap gap-2">
            {question.options.map((option) => {
              const checked = answers[question.key] === option.value;
              return (
                <label
                  key={option.value}
                  className={`cursor-pointer rounded-full border px-4 py-2 text-sm transition ${
                    checked ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-accent"
                  }`}
                >
                  <input
                    type="radio"
                    className="sr-only"
                    name={`${idPrefix}-${question.key}`}
                    value={option.value}
                    checked={checked}
                    onChange={() => onAnswer(question.key, option.value)}
                  />
                  {option.label}
                </label>
              );
            })}
          </div>
        </fieldset>
      ))}
      <div className="space-y-2">
        <Label htmlFor={`${idPrefix}-note`}>Muốn kể thêm? (không bắt buộc)</Label>
        <Textarea id={`${idPrefix}-note`} rows={3} value={note} onChange={(event) => onNote(event.target.value)} />
      </div>
    </div>
  );
}
