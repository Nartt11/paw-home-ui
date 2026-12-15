import http from "@/lib/http";
import apiEndpoints from "@/services/endpoint";
import type { PaginatedResponse } from "@/types/api.type";
import type {
  PostRisk,
  PostRiskListParams,
  ScamReviewPayload,
  ScamRiskMetrics,
} from "@/types/post-risk.type";

const postRiskService = {
  // GET /api/v1/admin/posts/risk (ADMIN) - flagged posts, highest risk first
  list(params: PostRiskListParams) {
    return http.get<PaginatedResponse<PostRisk>>(apiEndpoints.admin.postRisk.list, {
      params: {
        levels: params.levels?.length ? params.levels : undefined,
        reviewed: params.reviewed ?? false,
        page: params.page ?? 0,
        size: params.size ?? 10,
      },
    });
  },

  // GET /api/v1/admin/posts/{id}/risk (ADMIN) - computed on first request
  get(postId: string) {
    return http.get<PostRisk>(apiEndpoints.admin.postRisk.byPost(postId));
  },

  // POST /api/v1/admin/posts/{id}/risk/reassess (ADMIN)
  reassess(postId: string) {
    return http.post<PostRisk>(apiEndpoints.admin.postRisk.reassess(postId));
  },

  // PATCH /api/v1/admin/posts/{id}/risk (ADMIN) - CLEARED hides the notice, CONFIRMED removes the post
  review(postId: string, payload: ScamReviewPayload) {
    return http.patch<PostRisk, ScamReviewPayload>(apiEndpoints.admin.postRisk.byPost(postId), payload);
  },

  // GET /api/v1/admin/posts/risk/metrics (ADMIN)
  metrics() {
    return http.get<ScamRiskMetrics>(apiEndpoints.admin.postRisk.metrics);
  },
};

export default postRiskService;
