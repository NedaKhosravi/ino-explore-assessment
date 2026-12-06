import { milliseconds } from "./controls";
import { invalid } from "../errors";

export function createReconnect(delays: readonly number[], attempt: () => boolean, exhausted: () => void) {
  if (delays.length !== 3) invalid("Exactly three retry delays required");
  const timing = delays.map(value => milliseconds(value));
  let timer: ReturnType<typeof setTimeout> | undefined;
  let generation = 0;
  function cancel() {
    generation++;
    clearTimeout(timer);
    timer = undefined;
  }
  return {
    cancel,
    start() {
      cancel();
      const current = generation;
      const schedule = (index: number) => {
        timer = setTimeout(() => {
          timer = undefined;
          if (current !== generation) return;
          const connected = attempt();
          if (current !== generation || connected) return;
          if (index + 1 === timing.length) exhausted();
          else schedule(index + 1);
        }, timing[index]);
      };
      schedule(0);
    },
  };
}
