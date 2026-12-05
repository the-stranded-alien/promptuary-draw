// Runs work when the browser is idle, one task at a time (plan 6, Q1), so thumbnails
// never compete with drawing. Falls back to a short timeout where requestIdleCallback
// is missing (Safari).

type Task = () => Promise<unknown> | unknown;
const queue: Task[] = [];
let running = false;

const idle = (callback: () => void) => {
  if (typeof window !== "undefined" && "requestIdleCallback" in window) window.requestIdleCallback(callback, { timeout: 1500 });
  else setTimeout(callback, 60);
};

function pump() {
  if (running || !queue.length) return;
  running = true;
  idle(() => {
    const task = queue.shift()!;
    Promise.resolve().then(task).catch(() => undefined).finally(() => { running = false; pump(); });
  });
}

/** Queues `task` for idle time and resolves with its result. */
export function whenIdle<T>(task: () => Promise<T> | T): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    queue.push(() => Promise.resolve().then(task).then(resolve, reject));
    pump();
  });
}
