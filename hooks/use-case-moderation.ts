import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { rescueCaseKeys } from "@/hooks/use-rescue-case";
import http from "@/lib/http";
import apiEndpoints from "@/services/endpoint";
import type { PaginatedResponse } from "@/types/api.type";
import type { CaseFlagReason, FlaggedRescueCase, RescueTriage } from "@/types/rescue-case.type";

const moderationKeys = {
  triage: (caseId: string) => [...rescueCaseKeys.all, "triage", caseId] as const,
  flagged: (page: number, size: number) => [...rescueCaseKeys.all, "flagged", page, size] as const,
};

/** One flag per person; flagging again replaces the reason. */
export function useFlagCase() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ caseId, reason, note }: { caseId: string; reason: CaseFlagReason; note?: string }) =>
      http.post(apiEndpoints.rescueCases.flags(caseId), { reason, note: note?.trim() || undefined }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: rescueCaseKeys.all }),
  });
}

export function useWithdrawFlag() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (caseId: string) => http.delete(apiEndpoints.rescueCases.myFlag(caseId)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: rescueCaseKeys.all }),
  });
}

/** For staff who can handle the case, and admins. */
export function useCaseTriage(caseId?: string, enabled = true) {
  return useQuery({
    queryKey: moderationKeys.triage(caseId ?? ""),
    queryFn: () => http.get<RescueTriage>(apiEndpoints.rescueCases.triage(caseId as string)),
    enabled: enabled && !!caseId,
    retry: false,
  });
}

/** Admin: open cases the community flagged, most flagged first. */
export function useFlaggedCases(page: number, pageSize: number) {
  return useQuery({
    queryKey: moderationKeys.flagged(page, pageSize),
    queryFn: () =>
      http.get<PaginatedResponse<FlaggedRescueCase>>(apiEndpoints.admin.flaggedRescueCases, {
        params: { page, pageSize },
      }),
  });
}
