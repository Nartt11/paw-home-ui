"use client";

import * as React from "react";
import dynamic from "next/dynamic";
import { Loader2, LocateFixedIcon } from "lucide-react";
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
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useGeolocation } from "@/hooks/use-geolocation";
import { useResolveLocation } from "@/hooks/use-location";
import { useReportPetLost } from "@/hooks/use-my-pets";
import { apiErrorMessage } from "@/lib/api-error";

const LocationPickerMap = dynamic(() => import("@/components/map/LocationPickerMap"), {
  ssr: false,
  loading: () => <div className="h-56 animate-pulse rounded-lg bg-muted" />,
});

function nowLocal() {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

interface Place {
  latitude: number;
  longitude: number;
  locationText: string;
  provinceCode?: string;
  provinceName?: string;
  wardCode?: string;
  wardName?: string;
}

/**
 * Reports one of my pets lost: where and when it was last seen. Species, colour and photo come
 * from the pet's profile; the public sees the point blurred to about 300 m.
 */
export function ReportLostDialog({
  pet,
  open,
  onOpenChange,
  onReported,
}: {
  pet: { petId: string; name: string };
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onReported?: (caseId: string) => void;
}) {
  const report = useReportPetLost();
  const resolve = useResolveLocation();
  const geolocation = useGeolocation();
  const [place, setPlace] = React.useState<Place | null>(null);
  const [lastSeenAt, setLastSeenAt] = React.useState("");
  const [marks, setMarks] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [tried, setTried] = React.useState(false);

  const pick = async (latitude: number, longitude: number) => {
    setPlace((p) => ({ ...(p ?? { locationText: "" }), latitude, longitude }));
    try {
      const l = await resolve(latitude, longitude);
      setPlace({
        latitude,
        longitude,
        locationText: l.displayName ?? "",
        provinceCode: l.provinceCode,
        provinceName: l.provinceName,
        wardCode: l.wardCode,
        wardName: l.wardName,
      });
    } catch {
      // the point alone is enough to report
    }
  };

  const close = (next: boolean) => {
    if (!next) {
      setPlace(null);
      setLastSeenAt("");
      setMarks("");
      setDescription("");
      setPhone("");
      setTried(false);
    }
    onOpenChange(next);
  };

  const submit = async () => {
    setTried(true);
    if (!place) return;
    try {
      const created = await report.mutateAsync({
        petId: pet.petId,
        payload: {
          ...place,
          lastSeenAt: lastSeenAt ? `${lastSeenAt}:00` : undefined,
          distinctiveMarks: marks.trim() || undefined,
          description: description.trim() || undefined,
          contactPhone: phone.trim() || undefined,
        },
      });
      toast.success(`Đã báo ${pet.name} đi lạc. Hệ thống sẽ báo bạn khi có ca nhặt được giống bé.`);
      close(false);
      onReported?.(created.caseId);
    } catch (error) {
      toast.error(apiErrorMessage(error, "Chưa báo lạc được. Vui lòng thử lại."));
    }
  };

  return (
    <Dialog open={open} onOpenChange={close}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Báo {pet.name} đi lạc</DialogTitle>
          <DialogDescription>
            Loài, màu lông và ảnh lấy từ hồ sơ của bé. Mọi người chỉ thấy vị trí gần đúng trong khoảng 300 m.
          </DialogDescription>
        </DialogHeader>

        <div className="max-h-[60vh] space-y-4 overflow-y-auto pr-1">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label>
                Bé lạc ở đâu? <span aria-hidden>*</span>
              </Label>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => geolocation.locateThen((c) => void pick(c.lat, c.lng))}
                disabled={geolocation.status === "locating"}
              >
                {geolocation.status === "locating" ? (
                  <Loader2 className="size-4 animate-spin" aria-hidden />
                ) : (
                  <LocateFixedIcon className="size-4" aria-hidden />
                )}
                Dùng vị trí của tôi
              </Button>
            </div>
            <div className="overflow-hidden rounded-lg border">
              <LocationPickerMap
                latitude={place?.latitude}
                longitude={place?.longitude}
                onChange={({ latitude, longitude }) => void pick(latitude, longitude)}
              />
            </div>
            <p className={`text-xs ${tried && !place ? "text-destructive" : "text-muted-foreground"}`}>
              {place
                ? [place.locationText, place.wardName, place.provinceName].filter(Boolean).join(", ") || "Đã chọn vị trí"
                : "Nhấn lên bản đồ nơi bạn thấy bé lần cuối."}
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="lost-last-seen">Thấy bé lần cuối lúc</Label>
              <Input
                id="lost-last-seen"
                type="datetime-local"
                max={nowLocal()}
                value={lastSeenAt}
                onChange={(e) => setLastSeenAt(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="lost-phone">Số điện thoại liên hệ</Label>
              <Input id="lost-phone" type="tel" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="lost-marks">Dấu hiệu nhận biết</Label>
            <Input
              id="lost-marks"
              maxLength={500}
              placeholder="Ví dụ: vòng cổ đỏ, đốm trắng ở ngực"
              value={marks}
              onChange={(e) => setMarks(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="lost-description">Thêm thông tin</Label>
            <Textarea
              id="lost-description"
              rows={3}
              maxLength={2000}
              placeholder="Bé sợ người lạ, hay trốn dưới gầm xe..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => close(false)} disabled={report.isPending}>
            Huỷ
          </Button>
          <Button onClick={submit} disabled={report.isPending}>
            {report.isPending ? <Loader2 className="animate-spin" aria-hidden /> : null}
            Báo lạc
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
