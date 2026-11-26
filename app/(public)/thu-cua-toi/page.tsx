"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { Eye, EyeOff, HeartHandshake, PawPrint, Plus, Search } from "lucide-react";
import { toast } from "sonner";

import RequireAuth from "@/components/auth/RequireAuth";
import { PetCreateNew } from "@/components/pet/PetCreateNew";
import { ReportLostDialog } from "@/components/pet/ReportLostDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { APP_ROUTES } from "@/constants/routes";
import { useMyPets } from "@/hooks/use-followup";
import { useChangePetVisibility } from "@/hooks/use-my-pets";
import { useCreatePet, usePetDetail } from "@/hooks/use-pet";
import { apiErrorMessage } from "@/lib/api-error";
import { breedLabel, formatPetAge, petGenderLabel, petHealthLabel, speciesLabel } from "@/lib/pet-display";
import type { PetSummary } from "@/types/pet.type";

/** Shown only for pets adopted through PawHome, as the design asks: "Nhận nuôi từ {tổ chức}". */
function originLabel(pet: PetSummary) {
  if (pet.acquisitionType === "ADOPTED") {
    return `Nhận nuôi từ ${pet.sourceOrganization?.name ?? pet.organization?.name ?? "trung tâm"}`;
  }
  if (pet.acquisitionType === "TRANSFERRED") return "Bé bạn đã cứu và giữ lại";
  return null;
}

/** Public or private: private pets are seen only by you and admins. */
function VisibilityToggle({ petId }: { petId: string }) {
  const detail = usePetDetail(petId);
  const change = useChangePetVisibility();
  const visibility = detail.data?.visibility;
  if (!visibility) return null;
  const isPublic = visibility === "PUBLIC";
  return (
    <label className="flex items-center justify-between gap-3 text-sm">
      <span className="flex items-center gap-1.5 text-muted-foreground">
        {isPublic ? <Eye className="size-4" aria-hidden /> : <EyeOff className="size-4" aria-hidden />}
        {isPublic ? "Mọi người xem được hồ sơ" : "Chỉ mình bạn xem được"}
      </span>
      <Switch
        checked={isPublic}
        disabled={change.isPending}
        aria-label="Công khai hồ sơ bé"
        onCheckedChange={async (checked) => {
          try {
            await change.mutateAsync({ petId, visibility: checked ? "PUBLIC" : "PRIVATE" });
            toast.success(checked ? "Hồ sơ bé đã công khai." : "Hồ sơ bé chỉ mình bạn xem được.");
          } catch (error) {
            toast.error(apiErrorMessage(error));
          }
        }}
      />
    </label>
  );
}

function MyPets() {
  const petsQuery = useMyPets();
  const pets = petsQuery.data?.content ?? [];
  const createPet = useCreatePet();
  const [adding, setAdding] = React.useState(false);
  const [reporting, setReporting] = React.useState<PetSummary | null>(null);

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-10">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-foreground">Thú của tôi</h1>
          <p className="mt-1 text-muted-foreground">
            Các bé bạn đang nuôi: nhận nuôi qua PawHome, bé bạn đã cứu và giữ lại, hoặc bé nhà bạn.
          </p>
        </div>
        <Button onClick={() => setAdding(true)}>
          <Plus aria-hidden /> Thêm bé
        </Button>
      </div>

      {petsQuery.isPending ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[...Array(3)].map((_, index) => (
            <div key={index} className="h-64 animate-pulse rounded-2xl bg-muted" />
          ))}
        </div>
      ) : pets.length === 0 ? (
        <div className="mt-6 flex flex-col items-center gap-3 rounded-2xl border border-dashed px-6 py-14 text-center">
          <PawPrint className="h-9 w-9 text-muted-foreground" aria-hidden />
          <div className="font-semibold">Chưa có bé nào ở đây</div>
          <p className="max-w-md text-sm text-muted-foreground">
            Thêm bé nhà bạn để báo lạc nhanh khi cần. Bé bạn nhận nuôi hoặc cứu rồi giữ lại cũng sẽ hiện ở đây, kèm lịch
            hỏi thăm và hồ sơ sức khoẻ.
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <Button onClick={() => setAdding(true)}>
              <Plus aria-hidden /> Thêm bé nhà bạn
            </Button>
            <Button asChild variant="outline">
              <Link href={APP_ROUTES.ADOPTION}>Tìm bé cần nhà</Link>
            </Button>
          </div>
        </div>
      ) : (
        <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {pets.map((pet) => {
            const origin = originLabel(pet);
            const lost = pet.status === "LOST";
            return (
              <li key={pet.petId} className="flex flex-col overflow-hidden rounded-2xl border bg-card shadow-sm">
                <div className="relative aspect-[4/3] bg-muted">
                  {pet.imageUrl ? (
                    <Image src={pet.imageUrl} alt={pet.name} fill sizes="(min-width: 1024px) 33vw, 100vw" className="object-cover" />
                  ) : (
                    <PawPrint className="absolute inset-0 m-auto h-10 w-10 text-muted-foreground" aria-hidden />
                  )}
                  {lost ? (
                    <Badge className="absolute left-3 top-3 bg-rose-600 text-white">Đang thất lạc</Badge>
                  ) : null}
                </div>
                <div className="flex flex-1 flex-col gap-2 p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="text-lg font-semibold">{pet.name}</h2>
                    {pet.healthStatus ? <Badge variant="outline">{petHealthLabel(pet.healthStatus)}</Badge> : null}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {[speciesLabel(pet), breedLabel(pet), petGenderLabel(pet.gender), formatPetAge(pet.age)]
                      .filter((part) => part && part !== "—")
                      .join(" · ")}
                  </p>
                  {origin ? (
                    <p className="flex items-center gap-1.5 text-sm text-primary">
                      <HeartHandshake className="h-4 w-4" aria-hidden /> {origin}
                    </p>
                  ) : null}
                  {pet.acquisitionType === "ADOPTED" ? (
                    <Link href={APP_ROUTES.MY_ADOPTIONS} className="text-sm font-medium text-primary hover:underline">
                      Lịch hỏi thăm và hỗ trợ
                    </Link>
                  ) : null}

                  <div className="mt-auto space-y-3 border-t pt-3">
                    <VisibilityToggle petId={pet.petId} />
                    {lost ? (
                      <Button asChild variant="outline" size="sm" className="w-full">
                        <Link href="/ca-cua-toi">
                          <Search aria-hidden /> Xem ca báo lạc và gợi ý ghép
                        </Link>
                      </Button>
                    ) : (
                      <Button variant="outline" size="sm" className="w-full" onClick={() => setReporting(pet)}>
                        Báo bé đi lạc
                      </Button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <PetCreateNew
        open={adding}
        onOpenChange={setAdding}
        personal
        submitting={createPet.isPending}
        onSubmit={async (payload) => {
          try {
            await createPet.mutateAsync(payload);
            toast.success("Đã thêm bé. Hồ sơ mặc định chỉ mình bạn xem được.");
            setAdding(false);
          } catch (error) {
            toast.error(apiErrorMessage(error, "Chưa thêm được bé. Vui lòng thử lại."));
          }
        }}
      />

      {reporting ? (
        <ReportLostDialog
          pet={reporting}
          open={!!reporting}
          onOpenChange={(o) => !o && setReporting(null)}
        />
      ) : null}
    </div>
  );
}

export default function MyPetsPage() {
  return (
    <RequireAuth>
      <MyPets />
    </RequireAuth>
  );
}
