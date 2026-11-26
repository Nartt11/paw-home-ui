import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { HttpError } from "@/lib/http";
import matchingService from "@/services/matching";
import type { AdopterProfile } from "@/types/matching.type";

export const matchingKeys = {
  all: ["matching"] as const,
  profile: () => [...matchingKeys.all, "profile"] as const,
  suggestion: () => [...matchingKeys.all, "suggestion"] as const,
  pet: (petId: string) => [...matchingKeys.all, "pet", petId] as const,
};

/** null when the user has not saved a profile yet. */
export function useMyAdopterProfile(enabled = true) {
  return useQuery({
    queryKey: matchingKeys.profile(),
    queryFn: matchingService.getMyProfile,
    enabled,
  });
}

export function useAdopterProfileSuggestion(enabled = true) {
  return useQuery({
    queryKey: matchingKeys.suggestion(),
    queryFn: matchingService.getSuggestion,
    enabled,
  });
}

export function useSaveAdopterProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (profile: AdopterProfile) => matchingService.saveMyProfile(profile),
    onSuccess: (saved) => {
      queryClient.setQueryData(matchingKeys.profile(), saved);
      // every match shown so far was computed from the old profile
      queryClient.invalidateQueries({ queryKey: [...matchingKeys.all, "pet"] });
    },
  });
}

/** How well a pet fits the signed-in user. needsProfile is true when no profile is saved yet. */
export function usePetMatch(petId?: string, enabled = true) {
  const query = useQuery({
    queryKey: matchingKeys.pet(petId ?? ""),
    queryFn: () => matchingService.matchForPet(petId as string),
    enabled: enabled && !!petId,
    retry: (count, error) => !(error instanceof HttpError && error.status && error.status < 500) && count < 2,
  });
  const needsProfile =
    query.error instanceof HttpError && query.error.errorCode === "ADOPTER_PROFILE_REQUIRED";
  return { ...query, needsProfile };
}
