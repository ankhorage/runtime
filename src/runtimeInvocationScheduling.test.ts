import { expect, it } from 'bun:test';

import type {
  BindingValue,
  ComponentDataBindingRegistry,
  DataSourceDiagnostic,
} from '@ankhorage/contracts';

import type { dispatchRuntimeComponentEvent } from './runtimeActionRegistry';
import { composeRuntimeCapabilityExecutor } from './runtimeCapabilityExecutor';
import { dispatchRuntimeComponentEventWithReporting } from './runtimeEventExecution';
import { createRuntimeInvocationSchedulingContext } from './runtimeInvocationScheduling';
import { createRuntimeMemoryStateAdapter } from './runtimeStateAdapter';

const scheduledSearchBindings = {
  search: {
    componentId: 'search',
    events: {
      submit: [
        {
          target: {
            capability: 'repository.discover',
            result: 'discovery',
            schedule: { delayMs: 1, kind: 'debounce' },
          },
        },
        {
          target: {
            capability: 'state.set',
            input: {
              path: { kind: 'literal', value: 'repositories' },
              value: { capability: 'repository.discover', result: 'discovery' },
            },
          },
        },
      ],
    },
  },
} as unknown as ComponentDataBindingRegistry;

it('ignores a superseded non-abortable invocation before it writes results or dependent state', async () => {
  const scheduling = createRuntimeInvocationSchedulingContext();
  const stateAdapter = createRuntimeMemoryStateAdapter();
  const resultSlots: Record<string, BindingValue | undefined> = {};
  const completions = createPendingCapabilityCompletions();
  const executeCapability = composeRuntimeCapabilityExecutor({
    capabilityExecutor: completions.executeCapability,
    stateAdapter,
  });
  const dispatch = () =>
    dispatchScheduledSearch({ executeCapability, resultSlots, scheduling, stateAdapter });

  const first = dispatch();
  await waitFor(() => completions.pending.length === 1);
  const second = dispatch();
  await waitFor(() => completions.pending.length === 2);
  completions.pending[1]?.({ data: { repositories: ['latest'] }, ok: true });
  await second;
  completions.pending[0]?.({ data: { repositories: ['stale'] }, ok: true });
  await first;

  expect(resultSlots).toEqual({ discovery: { repositories: ['latest'] } });
  expect(stateAdapter.get('repositories')).toEqual({
    data: { repositories: ['latest'] },
    ok: true,
  });
  scheduling.dispose();
});

it('propagates diagnostics returned by a scheduled invocation', async () => {
  const scheduling = createRuntimeInvocationSchedulingContext();
  const reported: DataSourceDiagnostic[] = [];
  const diagnostics = await dispatchScheduledSearch({
    executeCapability: ({ capability }) =>
      Promise.resolve(
        capability === 'repository.discover'
          ? {
              diagnostics: [
                {
                  code: 'repository-unavailable',
                  message: 'Repository unavailable.',
                  severity: 'error' as const,
                },
              ],
              ok: false as const,
            }
          : { data: null, ok: true as const },
      ),
    onDiagnostics: (value) => reported.push(...value),
    scheduling,
  });

  expect(diagnostics).toEqual([
    { code: 'repository-unavailable', message: 'Repository unavailable.', severity: 'error' },
  ]);
  expect(reported).toEqual([...diagnostics]);
  scheduling.dispose();
});

it('disposes pending scheduled work without executing it', async () => {
  const scheduling = createRuntimeInvocationSchedulingContext();
  let calls = 0;
  const dispatch = dispatchScheduledSearch({
    executeCapability: () => {
      calls += 1;
      return Promise.resolve({ data: null, ok: true as const });
    },
    scheduling,
  });

  scheduling.dispose();
  await dispatch;
  expect(calls).toBe(0);
});

it('invokes receiver-sensitive browser timers with the global receiver', async () => {
  const timers = installReceiverSensitiveTimers();

  try {
    const scheduling = createRuntimeInvocationSchedulingContext();
    const scheduled = scheduling.scheduleAsync({
      delayMs: 100,
      identity: 'receiver-sensitive-timer',
      runAsync: () => Promise.resolve([]),
    });

    scheduling.cancel('receiver-sensitive-timer');

    expect(await scheduled).toEqual([]);
    expect(timers.receivers).toEqual([globalThis, globalThis]);
  } finally {
    timers.restore();
  }
});

function installReceiverSensitiveTimers() {
  const originalClearTimeout = globalThis.clearTimeout;
  const originalSetTimeout = globalThis.setTimeout;
  const originalClearTimeoutDescriptor = Object.getOwnPropertyDescriptor(
    globalThis,
    'clearTimeout',
  );
  const originalSetTimeoutDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'setTimeout');
  const receivers: unknown[] = [];
  const restore = () => {
    Object.defineProperty(
      globalThis,
      'clearTimeout',
      originalClearTimeoutDescriptor ?? {
        configurable: true,
        value: originalClearTimeout,
        writable: true,
      },
    );
    Object.defineProperty(
      globalThis,
      'setTimeout',
      originalSetTimeoutDescriptor ?? {
        configurable: true,
        value: originalSetTimeout,
        writable: true,
      },
    );
  };

  Object.defineProperty(globalThis, 'setTimeout', {
    configurable: true,
    value: function receiverSensitiveSetTimeout(this: unknown) {
      receivers.push(this);
      if (this !== globalThis) throw new TypeError('Illegal invocation');
      return Symbol('timer');
    },
    writable: true,
  });
  Object.defineProperty(globalThis, 'clearTimeout', {
    configurable: true,
    value: function receiverSensitiveClearTimeout(this: unknown) {
      receivers.push(this);
      if (this !== globalThis) throw new TypeError('Illegal invocation');
    },
    writable: true,
  });

  return { receivers, restore };
}

/*** Dispatches the schedule-bearing search action through Runtime's canonical event boundary. */
function dispatchScheduledSearch(args: {
  readonly executeCapability: Parameters<
    typeof dispatchRuntimeComponentEvent
  >[0]['executeCapability'];
  readonly scheduling: ReturnType<typeof createRuntimeInvocationSchedulingContext>;
  readonly resultSlots?: Record<string, BindingValue | undefined>;
  readonly stateAdapter?: ReturnType<typeof createRuntimeMemoryStateAdapter>;
  readonly onDiagnostics?: (diagnostics: readonly DataSourceDiagnostic[]) => void;
}): Promise<readonly DataSourceDiagnostic[]> {
  return dispatchRuntimeComponentEventWithReporting({
    dataBindings: scheduledSearchBindings,
    event: { payload: {}, sourceNodeId: 'search', type: 'searchInput.submit' },
    eventName: 'submit',
    executeCapability: args.executeCapability,
    invocationSchedulingContext: args.scheduling,
    node: { id: 'search', type: 'SearchInput' },
    onDiagnostics: args.onDiagnostics,
    resultSlots: args.resultSlots,
    stateAdapter: args.stateAdapter,
    writeResultSlot: (slot, value) => Object.assign(args.resultSlots ?? {}, { [slot]: value }),
  });
}

/*** Creates a capability executor whose promises intentionally ignore cancellation. */
function createPendingCapabilityCompletions() {
  const pending: ((value: { readonly data: BindingValue; readonly ok: true }) => void)[] = [];
  return {
    executeCapability: ({ capability }: { readonly capability: string }) =>
      capability === 'repository.discover'
        ? new Promise<{ readonly data: BindingValue; readonly ok: true }>((resolve) => {
            pending.push(resolve);
          })
        : Promise.resolve({ data: null, ok: true as const }),
    pending,
  };
}

/*** Waits for a scheduled asynchronous invocation to reach a deterministic test boundary. */
async function waitFor(predicate: () => boolean): Promise<void> {
  while (!predicate()) {
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
}
