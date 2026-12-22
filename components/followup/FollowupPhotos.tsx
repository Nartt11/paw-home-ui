"use client";

import * as React from "react";
import Image from "next/image";
import { ImagePlus, Loader2, X } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { useUploadTempMedia } from "@/hooks/use-media";
import { apiErrorMessage } from "@/lib/api-error";

export const MAX_FOLLOWUP_PHOTOS = 5;

export interface FollowupPhoto {
  mediaId: string;
  url: string;
}

/** Photos of the pet to send with a check-in. Uploading needs an account, so only show this to signed-in people. */
export function FollowupPhotoPicker({
  photos,
  onChange,
  onUploadingChange,
}: {
  photos: FollowupPhoto[];
  onChange: (photos: FollowupPhoto[]) => void;
  onUploadingChange?: (uploading: boolean) => void;
}) {
  const upload = useUploadTempMedia();
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = React.useState(false);

  const add = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []);
    event.target.value = "";
    if (files.length === 0) return;
    if (photos.length + files.length > MAX_FOLLOWUP_PHOTOS) {
      toast.error(`Gửi được tối đa ${MAX_FOLLOWUP_PHOTOS} ảnh.`);
      return;
    }
    setUploading(true);
    onUploadingChange?.(true);
    try {
      const uploads = await Promise.all(files.map((file) => upload.mutateAsync({ file })));
      onChange([...photos, ...uploads.map(({ mediaId, url }) => ({ mediaId, url }))]);
    } catch (error) {
      toast.error(apiErrorMessage(error, "Chưa tải được ảnh. Vui lòng thử lại."));
    } finally {
      setUploading(false);
      onUploadingChange?.(false);
    }
  };

  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">Ảnh của bé (không bắt buộc)</p>
      <p className="text-xs text-muted-foreground">Chỉ bạn và trung tâm đã trao bé xem được ở đây.</p>
      {photos.length > 0 ? (
        <ul className="grid grid-cols-4 gap-2 sm:grid-cols-5">
          {photos.map((photo, index) => (
            <li key={photo.mediaId} className="relative aspect-square overflow-hidden rounded-lg border bg-muted">
              <Image src={photo.url} alt={`Ảnh ${index + 1}`} fill sizes="96px" className="object-cover" unoptimized />
              <button
                type="button"
                aria-label={`Bỏ ảnh ${index + 1}`}
                onClick={() => onChange(photos.filter((item) => item.mediaId !== photo.mediaId))}
                className="absolute right-1 top-1 rounded-full bg-black/60 p-1 text-white hover:bg-black/80"
              >
                <X className="size-3" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      ) : null}
      <input ref={inputRef} type="file" multiple accept="image/jpeg,image/png,image/webp" className="hidden" aria-label="Chọn ảnh của bé" onChange={add} />
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={uploading || photos.length >= MAX_FOLLOWUP_PHOTOS}
        onClick={() => inputRef.current?.click()}
      >
        {uploading ? <Loader2 className="animate-spin" aria-hidden /> : <ImagePlus aria-hidden />}
        {uploading ? "Đang tải ảnh..." : "Thêm ảnh"}
      </Button>
    </div>
  );
}
