import { useMutation, useQueryClient } from "@tanstack/react-query";

import { petKeys } from "@/hooks/use-pet";
import { rescueCaseKeys } from "@/hooks/use-rescue-case";
import http from "@/lib/http";
import apiEndpoints from "@/services/endpoint";
import type { Pet, PetVisibility } from "@/types/pet.type";
import type { RescueCase } from "@/types/rescue-case.type";

export interface ReportLostPayload {
  latitude: number;
  longitude: number;
  locationText?: string;
  provinceCode?: string;
  provinceName?: string;
  wardCode?: string;
  wardName?: string;
  /** Local date-time, not in the future; now when empty. */
  lastSeenAt?: string;
  distinctiveMarks?: string;
  description?: string;
  contactPhone?: string;
}

/** Opens a LOST case for the pet; the pet stays LOST until it is found. */
export function useReportPetLost() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ petId, payload }: { petId: string; payload: ReportLostPayload }) =>
      http.post<RescueCase, ReportLostPayload>(apiEndpoints.pets.reportLost(petId), payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: petKeys.all });
      queryClient.invalidateQueries({ queryKey: rescueCaseKeys.all });
    },
  });
}

export function useChangePetVisibility() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ petId, visibility }: { petId: string; visibility: PetVisibility }) =>
      http.patch<Pet>(apiEndpoints.pets.visibility(petId, visibility)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: petKeys.all }),
  });
}
