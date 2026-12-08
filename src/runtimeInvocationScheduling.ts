import type { DataSourceDiagnostic } from '@ankhorage/contracts';
import { createDebouncedTask, createLatestAsyncCoordinator } from '@ankhorage/utility/scheduling';

export interface RuntimeInvocationSchedulingContext {
  cancel(identity: string): void;
  dispose(): void;
  scheduleAsync(args: {
    readonly delayMs: number;
    readonly identity: string;
    readonly runAsync: (signal: AbortSignal) => Promise<readonly DataSourceDiagnostic[]>;
  }): Promise<readonly DataSourceDiagnostic[]>;
}

interface ScheduledInvocation {
  readonly complete: (diagnostics: readonly DataSourceDiagnostic[]) => void;
  readonly runAsync: (signal: AbortSignal) => Promise<readonly DataSourceDiagnostic[]>;
}

interface ScheduledInvocationEntry {
  abortController?: AbortController;
  current?: ScheduledInvocation;
  debouncedTask: ReturnType<typeof createDebouncedTask<ReturnType<typeof setTimeout>>>;
  latestAsyncCoordinator: ReturnType<typeof createLatestAsyncCoordinator>;
}

const browserTimerScheduler = {
  cancel: (handle: ReturnType<typeof setTimeout>) => globalThis.clearTimeout(handle),
  schedule: (callback: () => void, timeoutMs: number) => globalThis.setTimeout(callback, timeoutMs),
};

/*** Creates one component-instance-owned scheduler for declarative binding invocations. */
export function createRuntimeInvocationSchedulingContext(): RuntimeInvocationSchedulingContext {
  const entries = new Map<string, ScheduledInvocationEntry>();

  const cancel = (entry: ScheduledInvocationEntry) => {
    entry.debouncedTask.cancel();
    entry.latestAsyncCoordinator.invalidate();
    entry.abortController?.abort();
    entry.abortController = undefined;
    entry.current?.complete([]);
    entry.current = undefined;
  };

  const createEntry = (delayMs: number): ScheduledInvocationEntry => {
    const latestAsyncCoordinator = createLatestAsyncCoordinator();
    const entry = {} as ScheduledInvocationEntry;
    entry.latestAsyncCoordinator = latestAsyncCoordinator;
    entry.debouncedTask = createDebouncedTask<ReturnType<typeof setTimeout>>(
      () => {
        const invocation = entry.current;
        if (invocation === undefined) return;
        const abortController = new AbortController();
        entry.abortController = abortController;
        void latestAsyncCoordinator
          .run({ load: () => invocation.runAsync(abortController.signal) })
          .then((result) => invocation.complete(result.applied ? result.value : []));
      },
      browserTimerScheduler,
      delayMs,
    );
    return entry;
  };

  return {
    cancel(identity) {
      const entry = entries.get(identity);
      if (entry !== undefined) cancel(entry);
    },
    dispose() {
      for (const entry of entries.values()) cancel(entry);
      entries.clear();
    },
    scheduleAsync({ delayMs, identity, runAsync }) {
      const entry = entries.get(identity) ?? createEntry(delayMs);
      entries.set(identity, entry);
      cancel(entry);
      return new Promise<readonly DataSourceDiagnostic[]>((complete) => {
        entry.current = { complete, runAsync };
        entry.debouncedTask.request();
      });
    },
  };
}
