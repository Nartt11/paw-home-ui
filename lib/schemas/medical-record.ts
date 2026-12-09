import { z } from "zod";

import { toDateInputValue } from "@/lib/datetime";

export const MEDICAL_RECORD_TYPE_LABEL = {
  VACCINATION: "Tiêm phòng",
  TREATMENT: "Điều trị",
  SURGERY: "Phẫu thuật",
} as const;

/** POST /pets/{id}/medical-records: the backend requires every field. */
export const medicalRecordSchema = z.object({
  recordType: z.enum(["VACCINATION", "TREATMENT", "SURGERY"]),
  recordDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Chọn ngày khám")
    .refine((value) => value <= toDateInputValue(new Date()), "Ngày khám không thể ở tương lai"),
  vaccine: z.string().trim().min(1, "Ghi tên vắc-xin hoặc thuốc đã dùng").max(255, "Tối đa 255 ký tự"),
  diagnosis: z.string().trim().min(1, "Ghi chẩn đoán hoặc lý do khám").max(1000, "Tối đa 1000 ký tự"),
  description: z.string().trim().min(1, "Ghi chú thêm cho lần khám này").max(2000, "Tối đa 2000 ký tự"),
});

export type MedicalRecordValues = z.infer<typeof medicalRecordSchema>;
