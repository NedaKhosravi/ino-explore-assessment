import { useSyncExternalStore } from "react";
import { vi } from "vitest";

export function createNavigationDriver() {
  let version = 0;
  let automatic = true;
  const listeners = new Set<() => void>();
  const requests: { href: string; options: { scroll?: boolean } }[] = [];
  const notify = () => { version++; listeners.forEach(listener => listener()); };
  const router = {
    replace: vi.fn((href: string, options: { scroll?: boolean } = {}) => {
      requests.push({ href, options });
      if (automatic) { window.history.replaceState(null, "", href); notify(); }
    }),
  };
  function useLocation() {
    useSyncExternalStore(listener => { listeners.add(listener); return () => listeners.delete(listener); },
      () => version, () => version);
    return new URL(window.location.href);
  }
  return {
    router, requests,
    useSearchParams: () => useLocation().searchParams,
    usePathname: () => useLocation().pathname,
    useRouter: () => router,
    reset(href = "/") { automatic = true; requests.length = 0; router.replace.mockClear();
      window.history.replaceState(null, "", href); notify(); },
    delay() { automatic = false; },
    accept(index = requests.length - 1) {
      window.history.replaceState(null, "", requests[index].href); notify();
    },
    history(href: string) {
      window.history.replaceState(null, "", href);
      window.dispatchEvent(new PopStateEvent("popstate")); notify();
    },
    get listenerCount() { return listeners.size; },
  };
}
