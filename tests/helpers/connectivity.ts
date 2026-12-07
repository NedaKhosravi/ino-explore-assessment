export function setOnline(online: boolean) {
  Object.defineProperty(navigator, "onLine", { configurable: true, value: online });
  window.dispatchEvent(new Event(online ? "online" : "offline"));
}

export function resetOnline() {
  Reflect.deleteProperty(navigator, "onLine");
}
