import {
  keepPreviousData,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import type {
  PostCreatePayload,
  PostFeedParams,
  PostListParams,
  PostUpdatePayload,
} from "@/types/post.type";
import postService from "@/services/post";

export const postKeys = {
  all: ["posts"] as const,

  lists: () => [...postKeys.all, "list"] as const,
  list: (params: PostListParams) => [...postKeys.lists(), params] as const,

  feeds: () => [...postKeys.all, "feed"] as const,
  feed: (params: PostFeedParams) => [...postKeys.feeds(), params] as const,

  details: () => [...postKeys.all, "detail"] as const,
  detail: (id: string) => [...postKeys.details(), id] as const,
};

export function usePosts(params: PostListParams) {
  return useQuery({
    queryKey: postKeys.list(params),
    queryFn: () => postService.getAllPosts(params),
    // keep the current page on screen while the next filter loads
    placeholderData: keepPreviousData,
  });
}

type FeedCursor = { cursor: string; cursorId?: string } | undefined;

export function usePostFeed(params: Omit<PostFeedParams, "cursor" | "cursorId">, enabled = true) {
  return useInfiniteQuery({
    enabled,
    queryKey: postKeys.feed(params as PostFeedParams),
    queryFn: ({ pageParam }) =>
      postService.getPostFeed({
        ...params,
        cursor: pageParam?.cursor,
        cursorId: pageParam?.cursorId,
      }),
    initialPageParam: undefined as FeedCursor,
    // the feed pages by (createdAt, postId): both values must go back, or posts sharing a timestamp are skipped
    getNextPageParam: (lastPage): FeedCursor =>
      lastPage.hasMore && lastPage.nextCursor
        ? { cursor: lastPage.nextCursor, cursorId: lastPage.nextCursorId }
        : undefined,
  });
}

/** "For you": posts ranked by the backend for this viewer (place, likes, open cases, scam risk). */
export function useForYouFeed(pageSize: number, enabled = true) {
  return useInfiniteQuery({
    enabled,
    // under feeds(), so a like updates this list too
    queryKey: [...postKeys.feeds(), "for-you", pageSize] as const,
    queryFn: ({ pageParam }) => postService.getForYouFeed(pageParam, pageSize),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => (lastPage.hasMore ? (lastPage.page ?? 0) + 1 : undefined),
  });
}

export function usePostDetail(id?: string) {
  return useQuery({
    queryKey: postKeys.detail(id ?? ""),
    queryFn: () => postService.getPostById(id as string),
    enabled: !!id,
  });
}

export function useCreatePost() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: PostCreatePayload) => postService.createPost(payload),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: postKeys.lists(),
      });

      queryClient.invalidateQueries({
        queryKey: postKeys.feeds(),
      });
    },
  });
}

export function useUpdatePost() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: PostUpdatePayload }) =>
      postService.updatePost(id, payload),

    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({
        queryKey: postKeys.lists(),
      });

      queryClient.invalidateQueries({
        queryKey: postKeys.feeds(),
      });

      queryClient.invalidateQueries({
        queryKey: postKeys.detail(variables.id),
      });
    },
  });
}

export function useDeletePost() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => postService.deletePost(id),

    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: postKeys.lists(),
      });

      queryClient.invalidateQueries({
        queryKey: postKeys.feeds(),
      });
    },
  });
}
