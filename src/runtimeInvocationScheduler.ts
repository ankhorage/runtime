import { createDebouncedTask, createLatestAsyncCoordinator } from '@ankhorage/utility/scheduling';

export interface RuntimeInvocationScheduler {
  dispose(): void;
  schedule(args: {
    readonly delayMs: number;
    readonly key: string;
    readonly run: (signal: AbortSignal) => Promise<() => void | Promise<void>>;
  }): void;
}

interface ScheduledInvocation {
  readonly cancel: () => void;
  readonly request: () => void;
  readonly replace: (run: (signal: AbortSignal) => Promise<() => void | Promise<void>>) => void;
}

/*** Creates execution-context-owned trailing schedulers for manifest invocations. */
export function createRuntimeInvocationScheduler(): RuntimeInvocationScheduler {
  const invocations = new Map<string, ScheduledInvocation>();

  return {
    dispose() {
      for (const invocation of invocations.values()) invocation.cancel();
      invocations.clear();
    },
    schedule({ delayMs, key, run }) {
      const existing = invocations.get(key);
      if (existing !== undefined) {
        existing.replace(run);
        existing.request();
        return;
      }

      const invocation = createScheduledInvocation(delayMs, run);
      invocations.set(key, invocation);
      invocation.request();
    },
  };
}

/*** Couples one debounced callback with latest-only and abortable asynchronous execution. */
function createScheduledInvocation(
  delayMs: number,
  initialRun: (signal: AbortSignal) => Promise<() => void | Promise<void>>,
): ScheduledInvocation {
  let run = initialRun;
  let controller: AbortController | undefined;
  const latest = createLatestAsyncCoordinator();
  const task = createDebouncedTask(
    () => {
      controller?.abort();
      controller = new AbortController();
      const activeController = controller;
      void latest.run({
        load: () => run(activeController.signal),
        onValue: (apply) => void apply(),
      });
    },
    { cancel: clearTimeout, schedule: setTimeout },
    delayMs,
  );

  return {
    cancel() {
      task.cancel();
      latest.invalidate();
      controller?.abort();
      controller = undefined;
    },
    replace(nextRun) {
      latest.invalidate();
      controller?.abort();
      controller = undefined;
      run = nextRun;
    },
    request: task.request,
  };
}
