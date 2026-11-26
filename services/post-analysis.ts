import http from "@/lib/http";
import apiEndpoints from "@/services/endpoint";
import type {
  ConfirmPostAnalysisPayload,
  PostAnalysis,
  PostAnalysisMetrics,
  PostAnalysisModel,
} from "@/types/post.type";

const postAnalysisService = {
  // PATCH /api/v1/posts/{id}/analysis/confirm (author) - accept or correct the labels
  confirm(postId: string, payload: ConfirmPostAnalysisPayload) {
    return http.patch<PostAnalysis, ConfirmPostAnalysisPayload>(apiEndpoints.posts.analysisConfirm(postId), payload);
  },

  // POST /api/v1/posts/{id}/analysis/reject (author)
  reject(postId: string) {
    return http.post<PostAnalysis>(apiEndpoints.posts.analysisReject(postId));
  },

  // POST /api/v1/posts/{id}/analysis/retry (author) - queue another analysis
  retry(postId: string) {
    return http.post<PostAnalysis>(apiEndpoints.posts.analysisRetry(postId));
  },

  // GET /api/v1/posts/{id}/analysis
  getAnalysis(postId: string) {
    return http.get<PostAnalysis>(apiEndpoints.posts.analysis(postId));
  },

  // GET /api/v1/admin/ai/post-analysis/metrics (ADMIN)
  getMetrics() {
    return http.get<PostAnalysisMetrics[]>(apiEndpoints.admin.ai.metrics);
  },

  // GET /api/v1/admin/ai/post-analysis/model (ADMIN)
  getModel() {
    return http.get<PostAnalysisModel>(apiEndpoints.admin.ai.model);
  },

  // PUT /api/v1/admin/ai/post-analysis/model (ADMIN) - must be in allowedModels
  switchModel(model: string) {
    return http.put<PostAnalysisModel, { model: string }>(
      apiEndpoints.admin.ai.model,
      { model },
    );
  },

  // DELETE /api/v1/admin/ai/post-analysis/model (ADMIN) - back to the default
  resetModel() {
    return http.delete<PostAnalysisModel>(apiEndpoints.admin.ai.model);
  },
};

export default postAnalysisService;
