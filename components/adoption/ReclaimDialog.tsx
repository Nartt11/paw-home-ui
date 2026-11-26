"use client";

import * as React from "react";
import Image from "next/image";
import { Loader2, Upload } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { adoptionKeys } from "@/hooks/use-adoption";
import { useUploadTempMedia } from "@/hooks/use-media";
import { petKeys } from "@/hooks/use-pet";
import { apiErrorMessage } from "@/lib/api-error";
import http from "@/lib/http";
import apiEndpoints from "@/services/endpoint";

const MAX_BYTES = 5 * 1024 * 1024;

/**
 * Takes an adopted pet back to the centre. A last resort: it needs a reason of at least ten
 * characters and a photo as proof, it costs the adopter reputation, and it is logged.
 */
export function ReclaimDialog({
  applicationId,
  petName,
  adopterName,
  open,
  onOpenChange,
}: {
  applicationId: string;
  petName?: string;
  adopterName?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const upload = useUploadTempMedia();
  const reclaim = useMutation({
    mutationFn: (body: { reason: string; proofId: string }) =>
      http.post(apiEndpoints.adoptions.reclaim(applicationId), body),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: adoptionKeys.all });
      queryClient.invalidateQueries({ queryKey: petKeys.all });
    },
  });
  const [reason, setReason] = React.useState("");
  const [file, setFile] = React.useState<File | null>(null);
  const [preview, setPreview] = React.useState<string | null>(null);
  const [tried, setTried] = React.useState(false);
  const inputRef = React.useRef<HTMLInputElement | null>(null);

  React.useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  const reasonOk = reason.trim().length >= 10;
  const busy = upload.isPending || reclaim.isPending;

  const close = (next: boolean) => {
    if (busy) return;
    if (!next) {
      setReason("");
      setFile(null);
      setPreview(null);
      setTried(false);
    }
    onOpenChange(next);
  };

  const pick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    if (!f.type.startsWith("image/") || f.size > MAX_BYTES) {
      toast.error("Chỉ nhận ảnh JPG, PNG hoặc WebP, tối đa 5 MB.");
      return;
    }
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const submit = async () => {
    setTried(true);
    if (!reasonOk || !file) return;
    try {
      const media = await upload.mutateAsync({ file });
      await reclaim.mutateAsync({ reason: reason.trim(), proofId: media.mediaId });
      toast.success(`Đã thu hồi ${petName ?? "bé"} về trung tâm.`);
      close(false);
      onOpenChange(false);
    } catch (error) {
      toast.error(apiErrorMessage(error, "Chưa thu hồi được. Vui lòng thử lại."));
    }
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Thu hồi {petName ?? "bé"}?</DialogTitle>
          <DialogDescription>
            Chỉ dùng khi bé không an toàn và gia đình {adopterName ? `của ${adopterName} ` : ""}không hợp tác. Bé trở về trung
            tâm, người nhận nuôi bị trừ điểm uy tín, và việc thu hồi được ghi vào nhật ký. Không hoàn tác được.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="reclaim-reason">Lý do</Label>
            <Textarea
              id="reclaim-reason"
              rows={4}
              maxLength={2000}
              placeholder="Bé bị nhốt ngoài ban công, có vết thương; đã nhắc hai lần nhưng gia đình không hợp tác..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              aria-invalid={tried && !reasonOk}
            />
            {tried && !reasonOk ? <p className="text-sm text-destructive">Ghi rõ lý do, ít nhất 10 ký tự.</p> : null}
          </div>

          <div className="space-y-2">
            <Label>Ảnh bằng chứng</Label>
            <input ref={inputRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={pick} />
            {preview ? (
              <div className="flex items-center gap-3">
                <div className="relative size-24 overflow-hidden rounded-lg border">
                  <Image src={preview} alt="Ảnh bằng chứng" fill className="object-cover" unoptimized />
                </div>
                <Button variant="outline" size="sm" onClick={() => inputRef.current?.click()} disabled={busy}>
                  Đổi ảnh
                </Button>
              </div>
            ) : (
              <Button
                variant="outline"
                className="w-full border-2 border-dashed py-6"
                onClick={() => inputRef.current?.click()}
                disabled={busy}
              >
                <Upload aria-hidden /> Chọn ảnh (tối đa 5 MB)
              </Button>
            )}
            {tried && !file ? <p className="text-sm text-destructive">Cần một ảnh làm bằng chứng.</p> : null}
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => close(false)} disabled={busy}>
            Huỷ
          </Button>
          <Button variant="destructive" onClick={submit} disabled={busy}>
            {busy ? <Loader2 className="animate-spin" aria-hidden /> : null}
            Thu hồi bé
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
