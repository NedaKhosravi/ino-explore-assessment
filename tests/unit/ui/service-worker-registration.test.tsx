import { render, act } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { ServiceWorkerRegistration } from "@/app/service-worker-registration";

afterEach(() => {
  vi.unstubAllEnvs();
  Reflect.deleteProperty(navigator, "serviceWorker");
});

it("registers only in production with support, and handles installation rejection", async () => {
  const register = vi.fn().mockRejectedValue(new Error("unavailable"));
  Object.defineProperty(navigator, "serviceWorker", { configurable: true, value: { register } });
  vi.stubEnv("NODE_ENV", "development");
  const dev = render(<ServiceWorkerRegistration />);
  expect(register).not.toHaveBeenCalled();
  dev.unmount();
  vi.stubEnv("NODE_ENV", "production");
  await act(async () => { render(<ServiceWorkerRegistration />); });
  expect(register).toHaveBeenCalledWith("/sw.js", { scope: "/", updateViaCache: "none" });
});

it("renders safely without browser service worker support", () => {
  vi.stubEnv("NODE_ENV", "production");
  expect(() => render(<ServiceWorkerRegistration />)).not.toThrow();
});
