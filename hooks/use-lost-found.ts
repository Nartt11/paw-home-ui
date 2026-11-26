import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { rescueCaseKeys } from "@/hooks/use-rescue-case";
import rescueService from "@/services/rescue-case/rescue-case";
import type { RescueCasePriority } from "@/types/rescue-case.type";

const matchesKey = (caseId: string) => [...rescueCaseKeys.all, "matches", caseId] as const;

/** Cases that may be the same animal. Only the reporter, handlers and admins may ask. */
export function useCaseMatches(caseId?: string, enabled = true) {
  return useQuery({
    queryKey: matchesKey(caseId ?? ""),
    queryFn: () => rescueService.getMatches(caseId as string),
    enabled: enabled && !!caseId,
    retry: false,
  });
}

/** Confirming closes both cases as reunited, so every case view is refreshed. */
export function useDecideCaseMatch() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ caseId, suggestionId, confirm }: { caseId: string; suggestionId: string; confirm: boolean }) => {
      if (confirm) await rescueService.confirmMatch(caseId, suggestionId);
      else await rescueService.rejectMatch(caseId, suggestionId);
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: rescueCaseKeys.all }),
  });
}

export function useConvertToRescue() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ caseId, priority }: { caseId: string; priority?: RescueCasePriority }) =>
      rescueService.convertToRescue(caseId, priority),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: rescueCaseKeys.all }),
  });
}
