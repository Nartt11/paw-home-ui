"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { Loader2Icon, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Field, FieldDescription, FieldError, FieldLabel, FieldLegend, FieldSet } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useAdopterProfileSuggestion, useMyAdopterProfile, useSaveAdopterProfile } from "@/hooks/use-matching";
import { apiErrorMessage } from "@/lib/api-error";
import { HOUSING_OPTIONS } from "@/lib/schemas/adoption-request";
import type { AdopterProfile } from "@/types/matching.type";

const BUILDING_RULES = [
  { value: "ALLOWED", label: "Được nuôi chó mèo" },
  { value: "SMALL_ONLY", label: "Chỉ được nuôi thú nhỏ" },
  { value: "NO_DOGS", label: "Không được nuôi chó" },
  { value: "NO_CATS", label: "Không được nuôi mèo" },
  { value: "NO_PETS", label: "Không được nuôi thú" },
  { value: "UNKNOWN", label: "Chưa rõ" },
] as const;

const optionalNumber = (min: number, max: number, message: string) =>
  z
    .string()
    .trim()
    .refine((v) => v === "" || (/^\d+$/.test(v) && Number(v) >= min && Number(v) <= max), message);

const schema = z.object({
  housingType: z.enum(["HOUSE", "APARTMENT", "DORMITORY", "FARM", "OTHER"], { message: "Hãy chọn nơi bạn đang ở" }),
  buildingRule: z.enum(["ALLOWED", "NO_PETS", "NO_DOGS", "NO_CATS", "SMALL_ONLY", "UNKNOWN"]),
  hasChildrenUnder5: z.boolean(),
  hasChildren5To8: z.boolean(),
  hasChildrenOver8: z.boolean(),
  allergyDog: z.boolean(),
  allergyCat: z.boolean(),
  hasDog: z.boolean(),
  hasCat: z.boolean(),
  hoursAwayPerDay: optionalNumber(0, 24, "Từ 0 đến 24 giờ"),
  activityLevel: z.number().min(1).max(5).nullable(),
  monthlyBudget: optionalNumber(0, 1_000_000_000, "Nhập số tiền, ví dụ 1000000"),
  emergencyVetBudget: optionalNumber(0, 1_000_000_000, "Nhập số tiền, ví dụ 3000000"),
  adjustmentWeeksExpected: optionalNumber(0, 104, "Từ 0 đến 104 tuần"),
  experienceLevel: z.number().min(1).max(5).nullable(),
  willingTraining: z.boolean(),
  intolerableBehaviors: z.string().max(1000, "Tối đa 1000 ký tự"),
  returnCircumstances: z.string().max(1000, "Tối đa 1000 ký tự"),
  relocationPlan: z.string().max(1000, "Tối đa 1000 ký tự"),
  consent: z.literal(true, { message: "Cần đồng ý để trung tâm đọc được hồ sơ khi bạn nộp đơn" }),
});

type Values = z.input<typeof schema>;

const EMPTY: Values = {
  housingType: undefined as unknown as Values["housingType"],
  buildingRule: "UNKNOWN",
  hasChildrenUnder5: false,
  hasChildren5To8: false,
  hasChildrenOver8: false,
  allergyDog: false,
  allergyCat: false,
  hasDog: false,
  hasCat: false,
  hoursAwayPerDay: "",
  activityLevel: null,
  monthlyBudget: "",
  emergencyVetBudget: "",
  adjustmentWeeksExpected: "",
  experienceLevel: null,
  willingTraining: true,
  intolerableBehaviors: "",
  returnCircumstances: "",
  relocationPlan: "",
  consent: false as unknown as true,
};

const text = (v?: number | null) => (v == null ? "" : String(v));
const num = (v: string) => (v.trim() === "" ? null : Number(v));
const orNull = (v: string) => (v.trim() === "" ? null : v.trim());

function toValues(p: AdopterProfile): Values {
  return {
    housingType: p.housingType,
    buildingRule: p.buildingRule ?? "UNKNOWN",
    hasChildrenUnder5: p.hasChildrenUnder5,
    hasChildren5To8: p.hasChildren5To8,
    hasChildrenOver8: p.hasChildrenOver8,
    allergyDog: p.allergyDog,
    allergyCat: p.allergyCat,
    hasDog: p.hasDog,
    hasCat: p.hasCat,
    hoursAwayPerDay: text(p.hoursAwayPerDay),
    activityLevel: p.activityLevel ?? null,
    monthlyBudget: text(p.monthlyBudget),
    emergencyVetBudget: text(p.emergencyVetBudget),
    adjustmentWeeksExpected: text(p.adjustmentWeeksExpected),
    experienceLevel: p.experienceLevel ?? null,
    willingTraining: p.willingTraining ?? true,
    intolerableBehaviors: p.intolerableBehaviors ?? "",
    returnCircumstances: p.returnCircumstances ?? "",
    relocationPlan: p.relocationPlan ?? "",
    // consent was given when it was first saved; saving again asks for it again
    consent: false as unknown as true,
  };
}

/** One to five, as a row of buttons with the two ends labelled. */
function Scale({
  value,
  onChange,
  low,
  high,
  label,
}: {
  value: number | null;
  onChange: (v: number) => void;
  low: string;
  high: string;
  label: string;
}) {
  return (
    <div>
      <div className="flex gap-2" role="radiogroup" aria-label={label}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={value === n}
            onClick={() => onChange(n)}
            className={`h-10 w-10 rounded-full border text-sm font-semibold transition ${
              value === n ? "border-primary bg-primary text-primary-foreground" : "bg-background hover:bg-muted"
            }`}
          >
            {n}
          </button>
        ))}
      </div>
      <div className="mt-1 flex w-[232px] justify-between text-xs text-muted-foreground">
        <span>{low}</span>
        <span>{high}</span>
      </div>
    </div>
  );
}

function CheckRow({ id, label, checked, onChange }: { id: string; label: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label htmlFor={id} className="flex cursor-pointer items-center gap-2 text-sm">
      <Checkbox id={id} checked={checked} onCheckedChange={(v) => onChange(v === true)} />
      {label}
    </label>
  );
}

/**
 * The adopter profile matching reads. Short on purpose; every answer is optional except where
 * the person lives and the consent, and an unanswered question only lowers the certainty.
 */
export function AdopterProfileForm() {
  const profileQuery = useMyAdopterProfile();
  const suggestionQuery = useAdopterProfileSuggestion();
  const save = useSaveAdopterProfile();
  const saved = profileQuery.data;

  const initial = React.useMemo(() => (saved ? toValues(saved) : EMPTY), [saved]);
  const form = useForm<Values>({ resolver: zodResolver(schema), values: initial });
  const { control, register, formState } = form;
  const errors = formState.errors;
  const suggestion = suggestionQuery.data;

  const onSubmit = form.handleSubmit(async (v) => {
    try {
      await save.mutateAsync({
        housingType: v.housingType,
        buildingRule: v.buildingRule,
        hasChildrenUnder5: v.hasChildrenUnder5,
        hasChildren5To8: v.hasChildren5To8,
        hasChildrenOver8: v.hasChildrenOver8,
        allergyDog: v.allergyDog,
        allergyCat: v.allergyCat,
        hasDog: v.hasDog,
        hasCat: v.hasCat,
        hoursAwayPerDay: num(v.hoursAwayPerDay),
        activityLevel: v.activityLevel,
        monthlyBudget: num(v.monthlyBudget),
        emergencyVetBudget: num(v.emergencyVetBudget),
        adjustmentWeeksExpected: num(v.adjustmentWeeksExpected),
        experienceLevel: v.experienceLevel,
        willingTraining: v.willingTraining,
        intolerableBehaviors: orNull(v.intolerableBehaviors),
        returnCircumstances: orNull(v.returnCircumstances),
        relocationPlan: orNull(v.relocationPlan),
        provinceCode: saved?.provinceCode ?? null,
        consent: true,
      });
      toast.success("Đã lưu hồ sơ. Mức phù hợp với từng bé đã được tính lại.");
    } catch (error) {
      toast.error(apiErrorMessage(error, "Chưa lưu được hồ sơ. Vui lòng thử lại."));
    }
  });

  if (profileQuery.isPending) {
    return <div className="h-64 animate-pulse rounded-xl bg-muted" />;
  }

  return (
    <form onSubmit={onSubmit} className="space-y-8" noValidate>
      <p className="text-sm text-muted-foreground">
        Trả lời một lần, dùng cho mọi đơn. Hệ thống so hồ sơ này với đặc điểm từng bé để cho bạn biết bé hợp với
        bạn tới đâu và cần chuẩn bị gì. Câu nào chưa trả lời chỉ làm kết quả kém chắc chắn hơn.
        {saved?.updatedAt ? ` Cập nhật lần cuối ${new Date(saved.updatedAt).toLocaleDateString("vi-VN")}.` : null}
      </p>

      <FieldSet>
        <FieldLegend>Chỗ ở</FieldLegend>
        <Field>
          <FieldLabel>Bạn đang ở</FieldLabel>
          <Controller
            control={control}
            name="housingType"
            render={({ field }) => (
              <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Bạn đang ở">
                {HOUSING_OPTIONS.map((o) => (
                  <button
                    key={o.value}
                    type="button"
                    role="radio"
                    aria-checked={field.value === o.value}
                    onClick={() => field.onChange(o.value)}
                    className={`rounded-full border px-4 py-2 text-sm transition ${
                      field.value === o.value ? "border-primary bg-primary text-primary-foreground" : "hover:bg-muted"
                    }`}
                  >
                    {o.label}
                  </button>
                ))}
              </div>
            )}
          />
          <FieldError errors={[errors.housingType]} />
        </Field>
        <Field>
          <FieldLabel>Nội quy chỗ ở về thú nuôi</FieldLabel>
          <Controller
            control={control}
            name="buildingRule"
            render={({ field }) => (
              // keyed: Radix Select keeps showing the old label when the form resets to the saved value
              <Select key={field.value} value={field.value} onValueChange={field.onChange}>
                <SelectTrigger className="w-full sm:w-72">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {BUILDING_RULES.map((r) => (
                    <SelectItem key={r.value} value={r.value}>
                      {r.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          />
          <FieldDescription>Chủ nhà hoặc ban quản lý chung cư cho phép tới đâu.</FieldDescription>
        </Field>
      </FieldSet>

      <FieldSet>
        <FieldLegend>Người và thú trong nhà</FieldLegend>
        <div className="grid gap-3 sm:grid-cols-2">
          {(
            [
              ["hasChildrenUnder5", "Có trẻ dưới 5 tuổi"],
              ["hasChildren5To8", "Có trẻ 5 đến 8 tuổi"],
              ["hasChildrenOver8", "Có trẻ trên 8 tuổi"],
              ["allergyDog", "Có người dị ứng lông chó"],
              ["allergyCat", "Có người dị ứng lông mèo"],
              ["hasDog", "Đang nuôi chó"],
              ["hasCat", "Đang nuôi mèo"],
            ] as const
          ).map(([name, label]) => (
            <Controller
              key={name}
              control={control}
              name={name}
              render={({ field }) => (
                <CheckRow id={`ap-${name}`} label={label} checked={field.value} onChange={field.onChange} />
              )}
            />
          ))}
        </div>
        {suggestion && (suggestion.hasDog || suggestion.hasCat) ? (
          <p className="flex items-start gap-2 rounded-lg bg-muted/60 p-3 text-sm">
            <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
            <span>
              Theo thú bạn đã đăng ký ở đây, nhà bạn đang nuôi{" "}
              {[suggestion.hasDog && "chó", suggestion.hasCat && "mèo"].filter(Boolean).join(" và ")}.{" "}
              <button
                type="button"
                className="font-medium text-primary underline-offset-2 hover:underline"
                onClick={() => {
                  form.setValue("hasDog", suggestion.hasDog, { shouldDirty: true });
                  form.setValue("hasCat", suggestion.hasCat, { shouldDirty: true });
                }}
              >
                Điền theo gợi ý
              </button>
            </span>
          </p>
        ) : null}
      </FieldSet>

      <FieldSet>
        <FieldLegend>Thời gian và chi phí</FieldLegend>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="ap-hours">Số giờ vắng nhà mỗi ngày</FieldLabel>
            <Input id="ap-hours" inputMode="numeric" placeholder="Ví dụ 8" {...register("hoursAwayPerDay")} />
            <FieldError errors={[errors.hoursAwayPerDay]} />
          </Field>
          <Field>
            <FieldLabel htmlFor="ap-weeks">Bạn sẵn sàng chờ bé quen nhà bao lâu (tuần)</FieldLabel>
            <Input id="ap-weeks" inputMode="numeric" placeholder="Ví dụ 4" {...register("adjustmentWeeksExpected")} />
            <FieldError errors={[errors.adjustmentWeeksExpected]} />
          </Field>
          <Field>
            <FieldLabel htmlFor="ap-budget">Chi phí nuôi mỗi tháng (đồng)</FieldLabel>
            <Input id="ap-budget" inputMode="numeric" placeholder="Ví dụ 1000000" {...register("monthlyBudget")} />
            <FieldError errors={[errors.monthlyBudget]} />
          </Field>
          <Field>
            <FieldLabel htmlFor="ap-vet">Có thể chi khi bé ốm đột xuất (đồng)</FieldLabel>
            <Input id="ap-vet" inputMode="numeric" placeholder="Ví dụ 3000000" {...register("emergencyVetBudget")} />
            <FieldError errors={[errors.emergencyVetBudget]} />
          </Field>
        </div>
        <Field>
          <FieldLabel>Nhịp sống của bạn</FieldLabel>
          <Controller
            control={control}
            name="activityLevel"
            render={({ field }) => (
              <Scale label="Nhịp sống" value={field.value} onChange={field.onChange} low="Yên tĩnh" high="Rất năng động" />
            )}
          />
        </Field>
      </FieldSet>

      <FieldSet>
        <FieldLegend>Kinh nghiệm</FieldLegend>
        <Field>
          <FieldLabel>Kinh nghiệm nuôi thú</FieldLabel>
          <Controller
            control={control}
            name="experienceLevel"
            render={({ field }) => (
              <Scale label="Kinh nghiệm" value={field.value} onChange={field.onChange} low="Lần đầu" high="Rất nhiều" />
            )}
          />
          <FieldDescription>Trung tâm đọc để biết nên hướng dẫn bạn tới đâu; không làm thay đổi mức phù hợp.</FieldDescription>
        </Field>
        <Controller
          control={control}
          name="willingTraining"
          render={({ field }) => (
            <label className="flex items-center justify-between gap-4 rounded-lg border p-3 text-sm">
              <span>Sẵn sàng dành thời gian huấn luyện bé</span>
              <Switch checked={field.value} onCheckedChange={field.onChange} />
            </label>
          )}
        />
      </FieldSet>

      <details className="group rounded-lg border p-4">
        <summary className="cursor-pointer text-sm font-medium">Câu hỏi thêm cho trung tâm (không bắt buộc)</summary>
        <div className="mt-4 space-y-4">
          <Field>
            <FieldLabel htmlFor="ap-intolerable">Hành vi bạn không thể chấp nhận</FieldLabel>
            <Textarea id="ap-intolerable" rows={2} placeholder="Ví dụ: cắn người, phá đồ liên tục" {...register("intolerableBehaviors")} />
            <FieldError errors={[errors.intolerableBehaviors]} />
          </Field>
          <Field>
            <FieldLabel htmlFor="ap-return">Khi nào bạn có thể phải trả bé</FieldLabel>
            <Textarea id="ap-return" rows={2} {...register("returnCircumstances")} />
            <FieldError errors={[errors.returnCircumstances]} />
          </Field>
          <Field>
            <FieldLabel htmlFor="ap-relocation">Nếu chuyển nhà, bạn sẽ làm gì với bé</FieldLabel>
            <Textarea id="ap-relocation" rows={2} {...register("relocationPlan")} />
            <FieldError errors={[errors.relocationPlan]} />
          </Field>
        </div>
      </details>

      <Field>
        <Controller
          control={control}
          name="consent"
          render={({ field }) => (
            <CheckRow
              id="ap-consent"
              label="Tôi đồng ý cho trung tâm mà tôi nộp đơn được đọc hồ sơ này."
              checked={field.value === true}
              onChange={field.onChange}
            />
          )}
        />
        <FieldError errors={[errors.consent]} />
      </Field>

      <div className="flex justify-end">
        <Button type="submit" disabled={save.isPending}>
          {save.isPending ? <Loader2Icon className="animate-spin" aria-hidden /> : null}
          {saved ? "Lưu thay đổi" : "Lưu hồ sơ"}
        </Button>
      </div>
    </form>
  );
}
