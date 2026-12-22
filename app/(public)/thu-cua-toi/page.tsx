"use client";

import * as React from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, HeartHandshake, MessageCircleHeart, MoreVertical, PawPrint, Pencil, Plus, Search, Stethoscope, Trash2 } from "lucide-react";
import { toast } from "sonner";

import RequireAuth from "@/components/auth/RequireAuth";
import { FollowupHistoryDialog } from "@/components/followup/FollowupHistory";
import { DeleteModal } from "@/components/common/admin/DeleteModal";
import { PetCreateNew } from "@/components/pet/PetCreateNew";
import { PetHealthDialog } from "@/components/pet/PetHealthDialog";
import { PetUpdateDialog } from "@/components/pet/PetUpdateDialog";
import { ReportLostDialog } from "@/components/pet/ReportLostDialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Switch } from "@/components/ui/switch";
import { APP_ROUTES } from "@/constants/routes";
import { useAdoptionsByUser } from "@/hooks/use-adoption";
import { useCurrentUser } from "@/hooks/use-current-user";
import { useFollowupTimeline, useMyPets } from "@/hooks/use-followup";
import { useChangePetVisibility } from "@/hooks/use-my-pets";
import { useCreatePet, useDeletePet, usePetDetail, useUpdatePet } from "@/hooks/use-pet";
import { useMyRescueCases } from "@/hooks/use-rescue-case";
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

/** Opens the check-ins of an adopted pet, and says at a glance how they stand. */
function FollowupButton({ applicationId, petName, onOpen }: { applicationId: string; petName: string; onOpen: () => void }) {
  const followups = useFollowupTimeline(applicationId).data ?? [];
  if (followups.length === 0) return null;
  const waiting = followups.some((followup) => followup.status === "SENT");
  const answered = followups.filter((followup) => followup.respondedAt).length;
  return (
    <Button
      variant={waiting ? "default" : "outline"}
      size="sm"
      className="w-full"
      aria-label={`Hỏi thăm sau nhận nuôi: ${petName}`}
      onClick={onOpen}
    >
      <MessageCircleHeart aria-hidden />
      {waiting ? "Hỏi thăm: chờ bạn trả lời" : `Hỏi thăm: đã trả lời ${answered}/${followups.length}`}
    </Button>
  );
}

/** Loads the full pet only when its edit dialog opens. Status is changed here too. */
function EditPetDialog({ petId, onClose }: { petId: string; onClose: () => void }) {
  const detail = usePetDetail(petId);
  const update = useUpdatePet();
  return (
    <PetUpdateDialog
      open
      onOpenChange={(open) => !open && onClose()}
      pet={detail.data ?? null}
      submitting={update.isPending || detail.isPending}
      onSubmit={async (payload) => {
        try {
          await update.mutateAsync({ petId, payload });
          toast.success("Đã lưu thông tin bé.");
          onClose();
        } catch (error) {
          toast.error(apiErrorMessage(error, "Chưa lưu được. Vui lòng thử lại."));
        }
      }}
    />
  );
}

function MyPets() {
  const petsQuery = useMyPets();
  const pets = petsQuery.data?.content ?? [];
  const createPet = useCreatePet();
  const [adding, setAdding] = React.useState(false);
  const [reporting, setReporting] = React.useState<PetSummary | null>(null);
  const [editing, setEditing] = React.useState<string | null>(null);
  const [health, setHealth] = React.useState<PetSummary | null>(null);
  const [removing, setRemoving] = React.useState<PetSummary | null>(null);
  const deletePet = useDeletePet();
  // My lost reports carry no pet id here, so a single open one is opened directly and several
  // land on the list of my reports.
  const hasLostPet = pets.some((pet) => pet.status === "LOST");
  const myCasesQuery = useMyRescueCases({ page: 0, pageSize: 50, status: ["REPORTED", "IN_PROGRESS"] }, hasLostPet);
  const openLostCases = (myCasesQuery.data?.content ?? []).filter((c) => c.caseType === "LOST");
  // The check-ins belong to the adoption, so find the completed one behind each adopted pet.
  const currentUser = useCurrentUser().data;
  const adoptions = useAdoptionsByUser(currentUser?.userId, { page: 0, pageSize: 50 }).data?.content ?? [];
  const adoptionOf = (petId: string) => adoptions.find((a) => a.petId === petId && a.status === "COMPLETED");
  // ?followup=<application id> (from a notification) opens that adoption's check-ins.
  const router = useRouter();
  const pathname = usePathname();
  const followupParam = useSearchParams().get("followup");
  const [followupId, setFollowupId] = React.useState<string | null>(null);
  const followupAdoption = adoptions.find((a) => a.applicationId === (followupId ?? followupParam));
  const lostCaseHref =
    openLostCases.length === 1 ? `/ca-cua-toi?tab=reported&case=${openLostCases[0].caseId}` : "/ca-cua-toi?tab=reported";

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
            const adoption = pet.acquisitionType === "ADOPTED" ? adoptionOf(pet.petId) : undefined;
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
                    <div className="flex items-center gap-1">
                      {pet.healthStatus ? <Badge variant="outline">{petHealthLabel(pet.healthStatus)}</Badge> : null}
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="size-8" aria-label={`Thao tác với ${pet.name}`}>
                            <MoreVertical aria-hidden />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem onClick={() => setEditing(pet.petId)}>
                            <Pencil aria-hidden /> Sửa thông tin, trạng thái
                          </DropdownMenuItem>
                          <DropdownMenuItem onClick={() => setHealth(pet)}>
                            <Stethoscope aria-hidden /> Hồ sơ sức khoẻ
                          </DropdownMenuItem>
                          {/* An adopted pet stays on record for its check-ins; the centre handles its exit. */}
                          {pet.acquisitionType !== "ADOPTED" ? (
                            <>
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                onClick={() => setRemoving(pet)}
                                className="text-destructive focus:bg-destructive/10 focus:text-destructive"
                              >
                                <Trash2 aria-hidden /> Xoá bé
                              </DropdownMenuItem>
                            </>
                          ) : null}
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </div>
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

                  <div className="mt-auto space-y-3 border-t pt-3">
                    <VisibilityToggle petId={pet.petId} />
                    {adoption ? (
                      <FollowupButton
                        applicationId={adoption.applicationId}
                        petName={pet.name}
                        onOpen={() => setFollowupId(adoption.applicationId)}
                      />
                    ) : null}
                    {lost ? (
                      <Button asChild variant="outline" size="sm" className="w-full">
                        <Link href={lostCaseHref}>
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

      {editing ? <EditPetDialog petId={editing} onClose={() => setEditing(null)} /> : null}

      {health ? (
        <PetHealthDialog
          petId={health.petId}
          petName={health.name}
          open={!!health}
          onOpenChange={(o) => !o && setHealth(null)}
        />
      ) : null}

      {followupAdoption ? (
        <FollowupHistoryDialog
          applicationId={followupAdoption.applicationId}
          petName={followupAdoption.petName}
          viewer="adopter"
          open
          onOpenChange={(open) => {
            if (open) return;
            setFollowupId(null);
            if (followupParam) router.replace(pathname);
          }}
        />
      ) : null}

      <DeleteModal
        open={!!removing}
        onOpenChange={(o) => !o && setRemoving(null)}
        title="Xoá bé khỏi Thú của tôi"
        description={
          <>
            <strong className="text-foreground">{removing?.name}</strong> sẽ không còn ở Thú của tôi và không ai xem được hồ sơ của bé nữa.
          </>
        }
        confirmText="Xoá bé"
        confirming={deletePet.isPending}
        onConfirm={async () => {
          if (!removing) return;
          try {
            await deletePet.mutateAsync(removing.petId);
            toast.success(`Đã xoá ${removing.name}.`);
            setRemoving(null);
          } catch (error) {
            toast.error(apiErrorMessage(error, "Chưa xoá được. Vui lòng thử lại."));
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
      <React.Suspense fallback={null}>
        <MyPets />
      </React.Suspense>
    </RequireAuth>
  );
}
