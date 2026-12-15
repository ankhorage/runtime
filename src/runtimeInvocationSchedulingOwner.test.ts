import { expect, it } from 'bun:test';

import type {
  BindingValue,
  ComponentDataBindingRegistry,
  DataSourceDiagnostic,
} from '@ankhorage/contracts';

import type { dispatchRuntimeComponentEvent } from './runtimeActionRegistry';
import { composeRuntimeCapabilityExecutor } from './runtimeCapabilityExecutor';
import { dispatchRuntimeComponentEventWithReporting } from './runtimeEventExecution';
import {
  createRuntimeEventOperationLifecycle,
  type RuntimeEventOperationState,
} from './runtimeEventOperationLifecycle';
import { createRuntimeInvocationSchedulingContext } from './runtimeInvocationScheduling';
import { createRuntimeMemoryStateAdapter } from './runtimeStateAdapter';

const ownerDiscoveryBindings = {
  owner: {
    componentId: 'owner',
    events: {
      changeText: [
        {
          target: {
            capability: 'repository.ownerInput',
            input: { source: { capability: 'textInput.changeText', path: 'payload.value' } },
            result: 'repository-source-owner-change',
          },
        },
        {
          target: {
            capability: 'state.set',
            input: {
              path: { kind: 'literal', value: 'repositorySource.owner' },
              value: {
                capability: 'repository.ownerInput',
                path: 'owner',
                result: 'repository-source-owner-change',
              },
            },
          },
        },
        {
          target: {
            capability: 'repository.discover',
            input: {
              source: {
                capability: 'repository.ownerInput',
                path: 'owner',
                result: 'repository-source-owner-change',
              },
            },
            result: 'repository-source-discovery',
            schedule: { delayMs: 1, kind: 'debounce' },
          },
          when: {
            source: {
              capability: 'repository.ownerInput',
              path: 'accepted',
              result: 'repository-source-owner-change',
            },
            operator: 'eq',
            value: { kind: 'literal', value: true },
          },
        },
        {
          target: {
            capability: 'state.set',
            input: {
              path: { kind: 'literal', value: 'repositorySource.repositories' },
              value: { capability: 'repository.discover', result: 'repository-source-discovery' },
            },
          },
        },
      ],
    },
  },
} as unknown as ComponentDataBindingRegistry;

it('preserves preceding owner input results for scheduled discovery conditions and input', async () => {
  const scheduling = createRuntimeInvocationSchedulingContext();
  const stateAdapter = createRuntimeMemoryStateAdapter();
  const discoveryInputs: (BindingValue | undefined)[] = [];
  const executeCapability = composeRuntimeCapabilityExecutor({
    capabilityExecutor: ({ capability, input }) => {
      if (capability === 'repository.ownerInput')
        return Promise.resolve({ data: { accepted: true, owner: 'acme' }, ok: true as const });
      if (capability === 'repository.discover') {
        discoveryInputs.push(input);
        return Promise.resolve({ data: { repositories: ['runtime'] }, ok: true as const });
      }
      return Promise.resolve({ data: null, ok: true as const });
    },
    stateAdapter,
  });

  await dispatchOwnerChange({ executeCapability, scheduling, stateAdapter, value: 'acme' });

  expect(discoveryInputs).toEqual([{ source: 'acme' }]);
  expect(stateAdapter.get('repositorySource.owner')).toEqual({ data: 'acme', ok: true });
  expect(stateAdapter.get('repositorySource.repositories')).toEqual({
    data: { repositories: ['runtime'] },
    ok: true,
  });
  scheduling.dispose();
});

it('releases a cancelled scheduled lifecycle before accepting its superseding owner input', async () => {
  const scheduling = createRuntimeInvocationSchedulingContext();
  const stateAdapter = createRuntimeMemoryStateAdapter();
  const states: RuntimeEventOperationState[] = [];
  const lifecycle = createRuntimeEventOperationLifecycle((state) => states.push(state));
  const discoveries = createPendingOwnerDiscoveries();
  const executeCapability = composeRuntimeCapabilityExecutor({
    capabilityExecutor: discoveries.executeCapability,
    stateAdapter,
  });

  const first = dispatchOwnerChange({
    eventOperationLifecycle: lifecycle,
    executeCapability,
    scheduling,
    stateAdapter,
    value: 'acme',
  });
  await waitFor(() => discoveries.pending.length === 1);
  const second = dispatchOwnerChange({
    eventOperationLifecycle: lifecycle,
    executeCapability,
    scheduling,
    stateAdapter,
    value: 'runtime',
  });
  await waitFor(() => discoveries.pending.length === 2);

  expect(stateAdapter.get('repositorySource.owner')).toEqual({ data: 'runtime', ok: true });
  discoveries.pending[1]?.({ data: { repositories: ['runtime'] }, ok: true });
  await second;
  const stateCount = states.length;
  discoveries.pending[0]?.({ data: { repositories: ['acme'] }, ok: true });
  await first;

  expect(states).toHaveLength(stateCount);
  expect(states.at(-1)).toEqual({
    capability: 'state.set',
    errorMessage: '',
    loading: false,
    nodeId: 'owner',
    status: 'success',
  });
  expect(stateAdapter.get('repositorySource.repositories')).toEqual({
    data: { repositories: ['runtime'] },
    ok: true,
  });
  scheduling.dispose();
});

/*** Dispatches the Atlas owner-to-discovery binding sequence through Runtime's event boundary. */
function dispatchOwnerChange(args: {
  readonly executeCapability: Parameters<
    typeof dispatchRuntimeComponentEvent
  >[0]['executeCapability'];
  readonly scheduling: ReturnType<typeof createRuntimeInvocationSchedulingContext>;
  readonly stateAdapter: ReturnType<typeof createRuntimeMemoryStateAdapter>;
  readonly value: string;
  readonly eventOperationLifecycle?: ReturnType<typeof createRuntimeEventOperationLifecycle>;
}): Promise<readonly DataSourceDiagnostic[]> {
  return dispatchRuntimeComponentEventWithReporting({
    dataBindings: ownerDiscoveryBindings,
    event: { payload: { value: args.value }, sourceNodeId: 'owner', type: 'textInput.changeText' },
    eventName: 'changeText',
    eventOperationLifecycle: args.eventOperationLifecycle,
    executeCapability: args.executeCapability,
    invocationSchedulingContext: args.scheduling,
    node: { id: 'owner', type: 'TextInput' },
    stateAdapter: args.stateAdapter,
  });
}

/*** Creates owner normalization and discovery calls whose discovery completion is test-controlled. */
function createPendingOwnerDiscoveries() {
  const pending: ((value: { readonly data: BindingValue; readonly ok: true }) => void)[] = [];
  return {
    executeCapability: ({
      capability,
      input,
    }: {
      readonly capability: string;
      readonly input?: unknown;
    }) => {
      if (capability === 'repository.ownerInput') {
        const source = asOwnerSource(input);
        return Promise.resolve({ data: { accepted: true, owner: source }, ok: true as const });
      }
      if (capability === 'repository.discover') {
        return new Promise<{ readonly data: BindingValue; readonly ok: true }>((resolve) => {
          pending.push(resolve);
        });
      }
      return Promise.resolve({ data: null, ok: true as const });
    },
    pending,
  };
}

/*** Reads the serializable owner field supplied by the declarative owner-input binding. */
function asOwnerSource(input: unknown): string {
  if (typeof input !== 'object' || input === null || !('source' in input)) return '';
  return typeof input.source === 'string' ? input.source : '';
}

/*** Waits for a scheduled asynchronous invocation to reach a deterministic test boundary. */
async function waitFor(predicate: () => boolean): Promise<void> {
  while (!predicate()) {
    await new Promise((resolve) => setTimeout(resolve, 0));
  }
}
