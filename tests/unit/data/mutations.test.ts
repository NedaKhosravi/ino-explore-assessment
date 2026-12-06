import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createMockExploreRepository } from "@/data/mock";

const id = "content-001";
describe("authoritative Like and Save", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => { vi.clearAllTimers(); vi.useRealTimers(); });
  it.each(["like", "save"] as const)("toggles %s twice and reconciles subsequent reads", async action => {
    const source = createMockExploreRepository({ latencyMs: 10 });
    const invoke = () => action === "like" ? source.repository.toggleLike(id) : source.repository.toggleSave(id);
    const original = source.state.getItems()[0];
    const first = invoke(); await vi.advanceTimersByTimeAsync(10);
    expect(await first).toEqual(action === "like" ? { contentId: id, isLiked: false, likeCount: 39 }
      : { contentId: id, isSaved: false, saveCount: 7 });
    const second = invoke(); await vi.advanceTimersByTimeAsync(10);
    await second;
    const read = source.repository.getExploreFeed({}); await vi.advanceTimersByTimeAsync(10);
    expect((await read).items[0]).toEqual(original);
    source.dispose();
  });
  it.each(["like", "save"] as const)("serializes repeated %s calls through failure", async action => {
    const source = createMockExploreRepository({ latencyMs: 10 });
    source.controls.failOnCall({ operation: action, contentId: id, call: 2 });
    source.controls.setLatencySequence([100, 1, 10]);
    const invoke = () => action === "like" ? source.repository.toggleLike(id) : source.repository.toggleSave(id);
    const original = source.state.getItems()[0];
    const calls = [invoke(), invoke(), invoke()];
    const all = Promise.allSettled(calls);
    await vi.advanceTimersByTimeAsync(100);
    expect(action === "like" ? source.state.getItems()[0].likeCount : source.state.getItems()[0].saveCount)
      .toBe(action === "like" ? original.likeCount - 1 : original.saveCount - 1);
    await vi.advanceTimersByTimeAsync(11);
    const results = await all;
    expect(results.map(r => r.status)).toEqual(["fulfilled", "rejected", "fulfilled"]);
    expect(source.state.getItems()[0]).toEqual(original);
    expect(vi.getTimerCount()).toBe(0);
    source.dispose();
  });
  it("preserves independent operations and all untouched record references", async () => {
    const source = createMockExploreRepository({ latencyMs: 10 });
    const before = source.state.getItems();
    source.controls.failNext({ operation: "like", contentId: id });
    const failure = expect(source.repository.toggleLike(id)).rejects.toMatchObject({ code: "simulated_failure" });
    const save = source.repository.toggleSave(id);
    const other = source.repository.toggleLike("content-002");
    await vi.advanceTimersByTimeAsync(10);
    await failure; await save; await other;
    const after = source.state.getItems();
    expect(after[0].likeCount).toBe(before[0].likeCount);
    expect(after[0].saveCount).toBe(before[0].saveCount - 1);
    expect(after[1].isLiked).toBe(true);
    for (let i=2; i<36; i++) expect(after[i]).toBe(before[i]);
    expect(after[0].creator).toBe(before[0].creator);
    expect(Object.isFrozen(after[0])).toBe(true);
    source.dispose();
  });
  it("commits concurrent successful Like and Save without overwriting fields", async () => {
    const source = createMockExploreRepository({ latencyMs: 10 });
    const calls = Promise.all([source.repository.toggleLike(id), source.repository.toggleSave(id)]);
    await vi.advanceTimersByTimeAsync(10); await calls;
    expect(source.state.getItems()[0]).toMatchObject({ isLiked: false, likeCount: 39, isSaved: false, saveCount: 7 });
    source.dispose();
  });
  it("keeps successful Like when an independent Save fails", async () => {
    const source = createMockExploreRepository({ latencyMs: 0 });
    source.controls.failNext({ operation: "save", contentId: id });
    const failed = expect(source.repository.toggleSave(id)).rejects.toMatchObject({ code: "simulated_failure" });
    const like = source.repository.toggleLike(id);
    await vi.runAllTimersAsync(); await failed; await like;
    expect(source.state.getItems()[0]).toMatchObject({ isLiked: false, likeCount: 39, isSaved: true, saveCount: 8 });
    source.dispose();
  });
  it("keeps zero counts valid through a complete toggle cycle", async () => {
    const source = createMockExploreRepository({ latencyMs: 0 });
    source.state.setItems(source.state.getItems().map(p => p.id === id
      ? Object.freeze({ ...p, likeCount: 0, isLiked: false, saveCount: 0, isSaved: false }) : p));
    const on = Promise.all([source.repository.toggleLike(id), source.repository.toggleSave(id)]);
    await vi.runAllTimersAsync(); await on;
    const off = Promise.all([source.repository.toggleLike(id), source.repository.toggleSave(id)]);
    await vi.runAllTimersAsync(); await off;
    expect(source.state.getItems()[0]).toMatchObject({ likeCount: 0, isLiked: false, saveCount: 0, isSaved: false });
    source.dispose();
  });
  it("does not consume failures for unknown IDs and keeps counts nonnegative", async () => {
    const source = createMockExploreRepository({ latencyMs: 0 });
    source.controls.failNext({ operation: "like" });
    await expect(source.repository.toggleLike("missing")).rejects.toMatchObject({ code: "not_found" });
    const failed = expect(source.repository.toggleLike(id)).rejects.toMatchObject({ code: "simulated_failure" });
    await vi.runAllTimersAsync(); await failed;
    expect(source.state.getItems()[0].likeCount).toBe(40);
    source.dispose();
  });
});
