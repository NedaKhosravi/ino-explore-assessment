import { describe, expect, it, vi } from "vitest";
import { createInteractionCoordinator } from "@/features/explore/interaction-coordinator";

describe("interaction coordination", () => {
  it("guards the same action synchronously and wakes only at final unlock", async () => {
    const coordinator = createInteractionCoordinator();
    const listener = vi.fn();
    coordinator.subscribe("a:like", listener);
    const releaseLike = coordinator.acquire("a:like")!;
    expect(coordinator.acquire("a:like")).toBeNull();
    const releaseSave = coordinator.acquire("a:save")!;
    let idle = false;
    const waiting = coordinator.waitForIdle(new AbortController().signal).then(() => { idle = true; });
    releaseLike();
    await Promise.resolve();
    expect(idle).toBe(false);
    releaseSave();
    await waiting;
    expect(coordinator.revision).toBe(4);
    expect(listener).toHaveBeenCalledTimes(2);
    releaseSave();
    expect(coordinator.revision).toBe(4);
  });
  it("rejects cancelled waiters and disposes resources", async () => {
    const coordinator = createInteractionCoordinator();
    coordinator.acquire("a:like");
    const controller = new AbortController();
    const waiting = coordinator.waitForIdle(controller.signal);
    controller.abort();
    await expect(waiting).rejects.toMatchObject({ name: "AbortError" });
    expect(coordinator.waiterCount).toBe(0);
    const other = coordinator.waitForIdle(new AbortController().signal);
    coordinator.dispose();
    await expect(other).rejects.toMatchObject({ name: "AbortError" });
    expect(coordinator.waiterCount).toBe(0);
    expect(coordinator.acquire("b:like")).toBeNull();
  });
});
