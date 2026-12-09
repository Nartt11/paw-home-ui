"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { Loader2, Plus, Stethoscope } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { useCreatePetMedicalRecord, usePetMedicalRecords } from "@/hooks/use-pet";
import { apiErrorMessage } from "@/lib/api-error";
import { formatDate, toDateInputValue } from "@/lib/datetime";
import { MEDICAL_RECORD_TYPE_LABEL, medicalRecordSchema, type MedicalRecordValues } from "@/lib/schemas/medical-record";

function emptyRecord(): MedicalRecordValues {
  return { recordType: "VACCINATION", recordDate: toDateInputValue(new Date()), vaccine: "", diagnosis: "", description: "" };
}

/** The health record of one of your pets: past visits, newest first, and a form to add one. */
export function PetHealthDialog({
  petId,
  petName,
  open,
  onOpenChange,
}: {
  petId: string;
  petName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const records = usePetMedicalRecords(open ? petId : undefined, { page: 0, pageSize: 50 });
  const create = useCreatePetMedicalRecord();
  const [adding, setAdding] = React.useState(false);

  const form = useForm<MedicalRecordValues>({
    resolver: zodResolver(medicalRecordSchema),
    defaultValues: emptyRecord(),
  });
  const { errors } = form.formState;

  const submit = form.handleSubmit(async (values) => {
    try {
      await create.mutateAsync({ petId, payload: values });
      toast.success("Đã thêm vào hồ sơ sức khoẻ.");
      form.reset(emptyRecord());
      setAdding(false);
    } catch (error) {
      toast.error(apiErrorMessage(error, "Chưa lưu được. Vui lòng thử lại."));
    }
  });

  const items = [...(records.data?.content ?? [])].sort((a, b) => b.recordDate.localeCompare(a.recordDate));

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next) setAdding(false);
        onOpenChange(next);
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Hồ sơ sức khoẻ của {petName}</DialogTitle>
          <DialogDescription>
            Tiêm phòng, điều trị và phẫu thuật. Hồ sơ của bé nhà bạn chỉ bạn xem được.
          </DialogDescription>
        </DialogHeader>

        {adding ? (
          <form onSubmit={submit} className="space-y-4" noValidate>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="record-type">Loại</Label>
                <Controller
                  control={form.control}
                  name="recordType"
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger id="record-type" className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(MEDICAL_RECORD_TYPE_LABEL).map(([value, label]) => (
                          <SelectItem key={value} value={value}>
                            {label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="record-date">Ngày</Label>
                <Input id="record-date" type="date" max={toDateInputValue(new Date())} {...form.register("recordDate")} aria-invalid={!!errors.recordDate} />
                {errors.recordDate ? <p className="text-xs text-destructive">{errors.recordDate.message}</p> : null}
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="record-vaccine">Vắc-xin hoặc thuốc</Label>
              <Input id="record-vaccine" placeholder="Ví dụ: Vắc-xin 7 bệnh, kháng sinh..." {...form.register("vaccine")} aria-invalid={!!errors.vaccine} />
              {errors.vaccine ? <p className="text-xs text-destructive">{errors.vaccine.message}</p> : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="record-diagnosis">Chẩn đoán hoặc lý do khám</Label>
              <Input id="record-diagnosis" placeholder="Ví dụ: Tiêm nhắc lại, viêm da..." {...form.register("diagnosis")} aria-invalid={!!errors.diagnosis} />
              {errors.diagnosis ? <p className="text-xs text-destructive">{errors.diagnosis.message}</p> : null}
            </div>
            <div className="space-y-2">
              <Label htmlFor="record-description">Ghi chú</Label>
              <Textarea id="record-description" rows={3} placeholder="Phòng khám, liều, lịch tái khám..." {...form.register("description")} aria-invalid={!!errors.description} />
              {errors.description ? <p className="text-xs text-destructive">{errors.description.message}</p> : null}
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setAdding(false)} disabled={create.isPending}>
                Huỷ
              </Button>
              <Button type="submit" disabled={create.isPending}>
                {create.isPending ? <Loader2 className="animate-spin" aria-hidden /> : null}
                Lưu
              </Button>
            </div>
          </form>
        ) : (
          <Button variant="outline" onClick={() => setAdding(true)} className="justify-self-start">
            <Plus aria-hidden /> Thêm lần khám
          </Button>
        )}

        <Separator />

        {records.isPending ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden /> Đang tải...
          </p>
        ) : records.isError ? (
          <p className="text-sm text-destructive">{apiErrorMessage(records.error, "Không tải được hồ sơ sức khoẻ.")}</p>
        ) : items.length === 0 ? (
          <p className="flex flex-col items-center gap-2 py-6 text-center text-sm text-muted-foreground">
            <Stethoscope className="size-7" aria-hidden />
            Chưa có lần khám nào. Ghi lại để không quên lịch tiêm nhắc.
          </p>
        ) : (
          <ul className="space-y-3">
            {items.map((record) => (
              <li key={record.recordId} className="rounded-xl border p-3">
                <div className="flex flex-wrap items-center gap-2">
                  {record.recordType ? <Badge variant="secondary">{MEDICAL_RECORD_TYPE_LABEL[record.recordType]}</Badge> : null}
                  <span className="text-sm font-medium">{formatDate(record.recordDate)}</span>
                </div>
                <p className="mt-1 text-sm font-semibold">{record.diagnosis}</p>
                {record.vaccine ? <p className="text-sm text-muted-foreground">Vắc-xin / thuốc: {record.vaccine}</p> : null}
                {record.description ? <p className="mt-1 whitespace-pre-line text-sm">{record.description}</p> : null}
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}
