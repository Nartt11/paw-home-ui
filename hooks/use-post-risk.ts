import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import postRiskService from "@/services/post-risk";
import type { PostRiskListParams, ScamReviewPayload } from "@/types/post-risk.type";

export const postRiskKeys = {
  all: ["post-risk"] as const,
  list: (params: PostRiskListParams) => [...postRiskKeys.all, "list", params] as const,
  byPost: (postId: string) => [...postRiskKeys.all, "post", postId] as const,
  metrics: () => [...postRiskKeys.all, "metrics"] as const,
};

export function usePostRiskList(params: PostRiskListParams, enabled = true) {
  return useQuery({
    queryKey: postRiskKeys.list(params),
    queryFn: () => postRiskService.list(params),
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function usePostRisk(postId?: string) {
  return useQuery({
    queryKey: postRiskKeys.byPost(postId ?? ""),
    queryFn: () => postRiskService.get(postId as string),
    enabled: !!postId,
  });
}

export function useScamRiskMetrics() {
  return useQuery({ queryKey: postRiskKeys.metrics(), queryFn: postRiskService.metrics });
}

/** An admin's decision, or a fresh assessment; the queue, the post and the feed all change. */
export function useReviewPostRisk() {
  const queryClient = useQueryClient();
  const refresh = (postId: string) => {
    queryClient.invalidateQueries({ queryKey: postRiskKeys.all });
    queryClient.invalidateQueries({ queryKey: ["posts"] });
    queryClient.invalidateQueries({ queryKey: postRiskKeys.byPost(postId) });
  };
  return {
    review: useMutation({
      mutationFn: ({ postId, payload }: { postId: string; payload: ScamReviewPayload }) =>
        postRiskService.review(postId, payload),
      onSuccess: (_data, { postId }) => refresh(postId),
    }),
    reassess: useMutation({
      mutationFn: (postId: string) => postRiskService.reassess(postId),
      onSuccess: (_data, postId) => refresh(postId),
    }),
  };
}
