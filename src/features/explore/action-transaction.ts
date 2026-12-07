import type { QueryClient, QueryKey } from "@tanstack/react-query";
import { captureFields, optimisticPatch, patchFeed, restoreFields, type PriorField } from "./feed-cache";
import { feedPrefix, type ContentAction, type ExploreDependencies, type FeedData } from "./types";

export async function executeAction({ repository, coordinator }: ExploreDependencies, client: QueryClient,
  contentId: string, action: ContentAction, release: () => void) {
  const snapshots: { key: QueryKey; fields: PriorField[] }[] = [];
  const feedbackKey = `${contentId}:${action}`;
  try {
    // Keep current patched data when cancelling a read started during an independent action.
    await client.cancelQueries({ queryKey: feedPrefix }, { revert: false });
    const entries = client.getQueriesData<FeedData>({ queryKey: feedPrefix });
    for (const [key, data] of entries) {
      if (!data) continue;
      const fields = captureFields(data, contentId, action);
      if (fields.length) snapshots.push({ key, fields });
    }
    const item = entries.flatMap(([, data]) => data?.pages.flatMap(page => page.items) ?? [])
      .find(item => item.id === contentId);
    if (!item) throw new Error("Content is no longer available");
    const optimistic = optimisticPatch(item, action);
    client.setQueriesData<FeedData>({ queryKey: feedPrefix }, data => data ? patchFeed(data, optimistic) : data);
    const result = action === "like" ? await repository.toggleLike(contentId) : await repository.toggleSave(contentId);
    if (result.contentId !== contentId || (action === "like") !== ("isLiked" in result)) {
      throw new Error("Interaction response did not match the request");
    }
    client.setQueriesData<FeedData>({ queryKey: feedPrefix }, data => data ? patchFeed(data, result) : data);
    coordinator.feedback.set(feedbackKey, false);
  } catch (error: unknown) {
    for (const snapshot of snapshots) {
      client.setQueryData<FeedData>(snapshot.key, data => data ? restoreFields(data, snapshot.fields) : data);
    }
    coordinator.feedback.set(feedbackKey, true);
    throw error;
  } finally { release(); }
}
