import { vi } from "vitest";

export class ControlledObserver {
  static instances: ControlledObserver[] = [];
  disconnected = false;
  target: Element | null = null;
  constructor(private callback: IntersectionObserverCallback) { ControlledObserver.instances.push(this); }
  observe(target: Element) { this.target = target; }
  unobserve() { this.target = null; }
  disconnect() { this.disconnected = true; this.target = null; }
  intersect() {
    if (!this.target || this.disconnected) return;
    this.callback([{ isIntersecting: true, target: this.target } as IntersectionObserverEntry],
      this as unknown as IntersectionObserver);
  }
  static install() { ControlledObserver.instances = []; vi.stubGlobal("IntersectionObserver", ControlledObserver); }
  static deliver() { ControlledObserver.instances.forEach(instance => instance.intersect()); }
}
