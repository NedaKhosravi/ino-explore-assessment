import type { Content, LikeResult, SaveResult } from "../index";
import { DataError, invalid } from "../errors";
import type { OperationControls, OperationToken } from "./controls";
import type { FeedState } from "./explore-repository";
import { delay } from "./delay";

function queued<T>(previous: Promise<void>, token: OperationToken, commit: () => T): Promise<T> {
  return new Promise((resolve, reject) => {
    let settled = false;
    function abort() {
      if (settled) return;
      settled = true;
      token.signal.removeEventListener("abort", abort);
      reject(new DataError("cancelled", "Mutation cancelled"));
    }
    if (token.signal.aborted) { abort(); return; }
    token.signal.addEventListener("abort", abort, { once: true });
    void previous.then(async () => {
      if (settled) return;
      try {
        await delay(token.latencyMs, [token.signal]);
        if (settled || token.signal.aborted) return;
        if (token.fail) throw new DataError("simulated_failure", "Action failed; try again");
        const result = commit();
        settled = true;
        resolve(result);
      } catch (error: unknown) {
        if (!settled) { settled = true; reject(error); }
      } finally {
        token.signal.removeEventListener("abort", abort);
      }
    });
  });
}

export function createMutations(state: FeedState, controls: OperationControls) {
  const queues = new Map<string, Promise<void>>();
  function toggle<T>(id: string, action: "like" | "save", patch: (item: Content) => { item: Content; result: T }): Promise<T> {
    try {
      const tokenId = JSON.stringify([id, action]);
      if (!state.getItems().some(item => item.id === id)) {
        throw new DataError("not_found", "Content not found", action, id);
      }
      const token = controls.reserve(action, id);
      const result = queued(queues.get(tokenId) ?? Promise.resolve(), token, () => {
        const items = state.getItems();
        const item = items.find(item => item.id === id);
        if (!item) throw new DataError("not_found", "Content not found", action, id);
        const next = patch(item);
        state.setItems(items.map(current => current.id === id ? Object.freeze(next.item) : current));
        return Object.freeze(next.result);
      });
      const tail = result.then(() => {}, () => {});
      queues.set(tokenId, tail);
      void tail.then(() => { if (queues.get(tokenId) === tail) queues.delete(tokenId); });
      return result;
    } catch (error: unknown) { return Promise.reject(error); }
  }
  function count(previous: number, active: boolean) {
    const next = previous + (active ? -1 : 1);
    if (!Number.isSafeInteger(next) || next < 0) invalid("Invalid resulting count");
    return next;
  }
  return {
    toggleLike(id: string): Promise<LikeResult> {
      return toggle(id, "like", item => {
        const isLiked = !item.isLiked;
        const likeCount = count(item.likeCount, item.isLiked);
        return { item: { ...item, isLiked, likeCount }, result: { contentId: id, isLiked, likeCount } };
      });
    },
    toggleSave(id: string): Promise<SaveResult> {
      return toggle(id, "save", item => {
        const isSaved = !item.isSaved;
        const saveCount = count(item.saveCount, item.isSaved);
        return { item: { ...item, isSaved, saveCount }, result: { contentId: id, isSaved, saveCount } };
      });
    },
  };
}
