import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import postAnalysisService from "@/services/post-analysis";
import type { ConfirmPostAnalysisPayload } from "@/types/post.type";

export const postAnalysisKeys = {
  all: ["post-analysis"] as const,
  byPost: (postId: string) => [...postAnalysisKeys.all, "post", postId] as const,
  metrics: () => [...postAnalysisKeys.all, "metrics"] as const,
  model: () => [...postAnalysisKeys.all, "model"] as const,
};

export function usePostAnalysis(postId?: string) {
  return useQuery({
    queryKey: postAnalysisKeys.byPost(postId ?? ""),
    queryFn: () => postAnalysisService.getAnalysis(postId as string),
    enabled: !!postId,
  });
}

/** The author's answer to the AI: confirm (possibly corrected), reject, or ask for another read. */
export function useReviewPostAnalysis(postId: string) {
  const queryClient = useQueryClient();
  const done = (data: unknown) => {
    queryClient.setQueryData(postAnalysisKeys.byPost(postId), data);
    // confirmed labels become the post's facets in the feed
    queryClient.invalidateQueries({ queryKey: ["posts"] });
  };
  return {
    confirm: useMutation({
      mutationFn: (payload: ConfirmPostAnalysisPayload) => postAnalysisService.confirm(postId, payload),
      onSuccess: done,
    }),
    reject: useMutation({ mutationFn: () => postAnalysisService.reject(postId), onSuccess: done }),
    retry: useMutation({ mutationFn: () => postAnalysisService.retry(postId), onSuccess: done }),
  };
}

export function usePostAnalysisMetrics() {
  return useQuery({
    queryKey: postAnalysisKeys.metrics(),
    queryFn: postAnalysisService.getMetrics,
  });
}

export function usePostAnalysisModel() {
  return useQuery({
    queryKey: postAnalysisKeys.model(),
    queryFn: postAnalysisService.getModel,
  });
}

export function useSwitchPostAnalysisModel() {
  const queryClient = useQueryClient();
  return useMutation({
    // null resets to the default model
    mutationFn: (model: string | null) =>
      model ? postAnalysisService.switchModel(model) : postAnalysisService.resetModel(),
    onSuccess: (data) => queryClient.setQueryData(postAnalysisKeys.model(), data),
  });
}
