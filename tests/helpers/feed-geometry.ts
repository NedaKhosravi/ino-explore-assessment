import { act } from "@testing-library/react";
import { vi } from "vitest";

export function feedGeometry(initialWidth = 1280, initialHeight = 800) {
  let width = initialWidth;
  let height = initialHeight;
  let offset = 0;
  const sizes = new Map<number, number>();
  const observers = new Map<ResizeObserverCallback, Set<Element>>();
  const mediaListeners = new Set<() => void>();
  const itemHeight = (index: number) => sizes.get(index) ?? [400, 800, 1200][index % 3];
  function rect(element: HTMLElement): DOMRect {
    if (element.dataset.testid === "explore-list") {
      return new DOMRect(0, 100 - offset, width, 1000);
    }
    const index = Number(element.dataset.feedIndex);
    if (!Number.isInteger(index)) return new DOMRect();
    const columns = width >= 768 ? 2 : 1;
    let top = 0;
    for (let i = index % columns; i < index; i += columns) top += itemHeight(i) + 20;
    const translated = /translateY\(([-\d.]+)px\)/.exec(element.style.transform);
    if (translated) top = Number(translated[1]);
    return new DOMRect((index % columns) * ((width + 20) / 2),
      100 + top - offset, columns === 2 ? (width - 20) / 2 : width, itemHeight(index));
  }
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(function (this: HTMLElement) {
    return rect(this);
  });
  vi.spyOn(HTMLElement.prototype, "offsetHeight", "get").mockImplementation(function (this: HTMLElement) {
    return rect(this).height;
  });
  vi.stubGlobal("ResizeObserver", class {
    constructor(private callback: ResizeObserverCallback) { observers.set(callback, new Set()); }
    observe(element: Element) { observers.get(this.callback)?.add(element); }
    unobserve(element: Element) { observers.get(this.callback)?.delete(element); }
    disconnect() { observers.delete(this.callback); }
  });
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("min-width") ? width >= 768 : false,
    addEventListener: (_: string, callback: () => void) => mediaListeners.add(callback),
    removeEventListener: (_: string, callback: () => void) => mediaListeners.delete(callback),
  }));
  vi.stubGlobal("innerWidth", width);
  vi.stubGlobal("innerHeight", height);
  Object.defineProperty(window, "scrollY", { configurable: true, get: () => offset });
  const scroll = (next: number) => {
    offset = Math.max(0, next);
    window.dispatchEvent(new Event("scroll"));
  };
  vi.spyOn(window, "scrollTo").mockImplementation((options?: ScrollToOptions | number, y?: number) => {
    scroll(typeof options === "number" ? y ?? 0 : options?.top ?? offset);
  });
  function notify() {
    observers.forEach((elements, callback) => {
      const entries = [...elements].map(target => ({
        target, contentRect: rect(target as HTMLElement),
        borderBoxSize: [{ blockSize: rect(target as HTMLElement).height, inlineSize: width }],
      } as unknown as ResizeObserverEntry));
      callback(entries, {} as ResizeObserver);
    });
  }
  return {
    scroll: (next: number) => act(() => scroll(next)),
    resize(nextWidth: number, nextHeight = height) {
      act(() => {
        width = nextWidth; height = nextHeight;
        vi.stubGlobal("innerWidth", width); vi.stubGlobal("innerHeight", height);
        mediaListeners.forEach(listener => listener());
        window.dispatchEvent(new Event("resize")); notify();
      });
    },
    measure(index: number, size: number) { act(() => { sizes.set(index, size); notify(); }); },
    observers, mediaListeners,
    restore() { vi.restoreAllMocks(); vi.unstubAllGlobals(); Object.defineProperty(window, "scrollY", { configurable: true, value: 0 }); },
  };
}
