import { createStore } from "zustand/vanilla";

export function createActionFeedbackStore() {
  let disposed = false;
  const store = createStore<Readonly<Record<string, boolean>>>(() => ({}));
  return {
    store,
    set(key: string, failed: boolean) {
      if (disposed || Boolean(store.getState()[key]) === failed) return;
      store.setState(state => ({ ...state, [key]: failed }), true);
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      store.setState({}, true);
    },
  };
}
