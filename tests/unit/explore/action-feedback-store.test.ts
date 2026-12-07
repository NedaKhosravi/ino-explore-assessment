import { expect, it, vi } from "vitest";
import { createActionFeedbackStore } from "@/features/explore/action-feedback-store";

it("keeps action errors independent, preserves no-op identity and rejects disposed writes", () => {
  const feedback = createActionFeedbackStore();
  const notify = vi.fn();
  const unsubscribe = feedback.store.subscribe(notify);
  const initial = feedback.store.getState();
  feedback.set("a:like", false);
  expect(feedback.store.getState()).toBe(initial);
  feedback.set("a:like", true);
  feedback.set("b:save", true);
  feedback.set("a:like", false);
  expect(feedback.store.getState()["a:like"]).toBe(false);
  expect(feedback.store.getState()["b:save"]).toBe(true);
  expect(notify).toHaveBeenCalledTimes(3);
  feedback.dispose();
  const disposed = feedback.store.getState();
  feedback.set("b:save", true);
  feedback.dispose();
  expect(feedback.store.getState()).toBe(disposed);
  unsubscribe();
});
