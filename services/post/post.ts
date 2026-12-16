import http from "@/lib/http";
import apiEndpoints from "@/services/endpoint";
import type { PaginatedResponse } from "@/types/api.type";
import type {
  Post,
  PostCreatePayload,
  PostFeedParams,
  PostListParams,
  PostSummary,
  PostUpdatePayload,
} from "@/types/post.type";

export interface CursorPage<T> {
  items: T[];
  nextCursor?: string;
  /** Send back as cursorId together with nextCursor. */
  nextCursorId?: string;
  hasMore: boolean;
  /** Only in the "for you" feed, which pages by number. */
  page?: number;
}

const postService = {
  async getAllPosts(
    params: PostListParams,
  ): Promise<PaginatedResponse<PostSummary>> {
    return await http.get<PaginatedResponse<PostSummary>>(
      apiEndpoints.posts.root,
      {
        params,
      },
    );
  },

  async getPostFeed(params: PostFeedParams): Promise<CursorPage<PostSummary>> {
    return await http.get<CursorPage<PostSummary>>(apiEndpoints.posts.feed, {
      params,
    });
  },

  /** Ranked for the viewer; returned in the feed's page shape so likes update it like any feed. */
  async getForYouFeed(page: number, size: number): Promise<CursorPage<PostSummary>> {
    const res = await http.get<PaginatedResponse<PostSummary>>(apiEndpoints.posts.forYou, {
      params: { page, size },
    });
    return { items: res.content, hasMore: !res.last, page: res.page };
  },

  async getPostById(id: string): Promise<Post> {
    return await http.get<Post>(apiEndpoints.posts.byId(id));
  },

  async createPost(payload: PostCreatePayload): Promise<Post> {
    return await http.post<Post, PostCreatePayload>(
      apiEndpoints.posts.root,
      payload,
    );
  },

  async updatePost(id: string, payload: PostUpdatePayload): Promise<Post> {
    return await http.put<Post, PostUpdatePayload>(
      apiEndpoints.posts.byId(id),
      payload,
    );
  },

  async deletePost(id: string): Promise<void> {
    await http.delete(apiEndpoints.posts.byId(id));
  },
};

export default postService;
