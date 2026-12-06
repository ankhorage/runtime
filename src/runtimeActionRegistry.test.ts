import type { ComponentDataBindingRegistry, UiNode } from '@ankhorage/contracts';
import { expect, it } from 'bun:test';

import {
  createComponentEventFromHandlerArgs,
  dispatchRuntimeComponentEvent,
} from './runtimeActionRegistry';
import { composeRuntimeCapabilityExecutor } from './runtimeCapabilityExecutor';
import { createRuntimeInvocationScheduler } from './runtimeInvocationScheduler';
import { createRuntimeMemoryStateAdapter } from './runtimeStateAdapter';

const node: UiNode = { id: 'sign-in', type: 'SignInForm' };

it('retains the component-supplied canonical emitted capability identity', () => {
  expect(
    createComponentEventFromHandlerArgs({
      capability: 'signInForm.submit',
      eventName: 'submit',
      handlerArgs: [{ email: 'ada@example.com' }],
      node,
    }),
  ).toEqual({
    payload: { email: 'ada@example.com' },
    sourceNodeId: 'sign-in',
    type: 'signInForm.submit',
  });
});

it('preserves a scalar submit value for SearchInput bindings', () => {
  expect(
    createComponentEventFromHandlerArgs({
      capability: 'searchInput.submit',
      eventName: 'submit',
      handlerArgs: ['Alpine'],
      node: { id: 'company-search', type: 'SearchInput' },
    }),
  ).toEqual({
    payload: { value: 'Alpine' },
    sourceNodeId: 'company-search',
    type: 'searchInput.submit',
  });
});

it('preserves structured submit payloads for SignInForm and OtpForm bindings', () => {
  expect(
    createComponentEventFromHandlerArgs({
      capability: 'signInForm.submit',
      eventName: 'submit',
      handlerArgs: [{ identifier: 'ada@example.com', identifierKind: 'email', secret: 'secret' }],
      node,
    }),
  ).toEqual({
    payload: { identifier: 'ada@example.com', identifierKind: 'email', secret: 'secret' },
    sourceNodeId: 'sign-in',
    type: 'signInForm.submit',
  });
  expect(
    createComponentEventFromHandlerArgs({
      capability: 'otpForm.submit',
      eventName: 'submit',
      handlerArgs: [{ otp: '123456' }],
      node: { id: 'verify', type: 'OtpForm' },
    }),
  ).toEqual({
    payload: { otp: '123456' },
    sourceNodeId: 'verify',
    type: 'otpForm.submit',
  });
});

it('wraps SignUpForm submit values under the canonical values payload field', () => {
  expect(
    createComponentEventFromHandlerArgs({
      capability: 'signUpForm.submit',
      eventName: 'submit',
      handlerArgs: [{ email: 'ada@example.com', name: 'Ada', password: 'secret' }],
      node: { id: 'sign-up', type: 'SignUpForm' },
    }),
  ).toEqual({
    payload: { values: { email: 'ada@example.com', name: 'Ada', password: 'secret' } },
    sourceNodeId: 'sign-up',
    type: 'signUpForm.submit',
  });
});

it('preserves empty payloads for argument-free submissions', () => {
  expect(
    createComponentEventFromHandlerArgs({
      capability: 'form.submit',
      eventName: 'submit',
      handlerArgs: [],
      node: { id: 'form', type: 'Form' },
    }),
  ).toEqual({
    payload: {},
    sourceNodeId: 'form',
    type: 'form.submit',
  });
});

const createProject = {
  capability: 'api.studio-workspace.projects.create',
  input: {
    body: {
      kind: 'object',
      fields: {
        name: { capability: 'state.projectName' },
        template: { capability: 'state.selectedTemplate' },
      },
    },
  },
} as const;

it('resolves state-backed event inputs and conditions from the provided state adapter at invocation time', async () => {
  const stateAdapter = createRuntimeMemoryStateAdapter({
    initialState: { projectName: 'Initial', selectedTemplate: 'blank' },
  });
  const dataBindings = {
    create: {
      events: {
        press: [
          {
            target: createProject,
            when: {
              operator: 'eq',
              source: { capability: 'state.selectedTemplate' },
              value: { kind: 'literal', value: 'blog' },
            },
          },
        ],
      },
    },
  } as unknown as ComponentDataBindingRegistry;
  const inputs: unknown[] = [];
  const dispatch = () =>
    dispatchRuntimeComponentEvent({
      dataBindings,
      event: { payload: {}, sourceNodeId: 'create', type: 'press' },
      eventName: 'press',
      executeCapability: (request) => {
        inputs.push(request.input);
        return Promise.resolve({ data: null, ok: true });
      },
      node: { id: 'create', type: 'Button' },
      stateAdapter,
    });

  await dispatch();
  expect(inputs).toEqual([]);

  stateAdapter.set('projectName', 'Docs');
  stateAdapter.set('selectedTemplate', 'blog');
  await dispatch();
  expect(inputs).toEqual([{ body: { name: 'Docs', template: 'blog' } }]);
});

it('preserves openChange values while dispatching them into the StateAdapter', async () => {
  const stateAdapter = createRuntimeMemoryStateAdapter();
  const executeCapability = composeRuntimeCapabilityExecutor({
    apiCapabilityExecutor: () => Promise.resolve({ data: {}, ok: true as const }),
    stateAdapter,
  });
  const dataBindings: ComponentDataBindingRegistry = {
    popover: {
      componentId: 'popover',
      events: {
        openChange: [
          {
            target: {
              capability: 'state.set',
              input: {
                path: { kind: 'literal', value: 'popover.open' },
                value: { capability: 'popover.openChange', path: 'payload.open' },
              },
            },
          },
        ],
      },
    },
  };

  for (const open of [true, false]) {
    const event = createComponentEventFromHandlerArgs({
      capability: 'popover.openChange',
      eventName: 'openChange',
      handlerArgs: [open],
      node: { id: 'popover', type: 'Popover' },
    });
    const diagnostics = await dispatchRuntimeComponentEvent({
      dataBindings,
      event,
      eventName: 'openChange',
      executeCapability,
      node: { id: 'popover', type: 'Popover' },
    });

    expect(event.payload).toEqual({ open });
    expect(diagnostics).toEqual([]);
    expect(stateAdapter.get('popover.open')).toEqual({ data: open, ok: true });
  }
});

it('runs preceding actions immediately and applies only the latest scheduled result before dependents', () =>
  assertScheduledDiscovery());

async function assertScheduledDiscovery(): Promise<void> {
  const stateAdapter = createRuntimeMemoryStateAdapter();
  const scheduler = createRuntimeInvocationScheduler();
  const executeCapability = composeRuntimeCapabilityExecutor({
    apiCapabilityExecutor: ({ input }) =>
      Promise.resolve({
        data: { value: (input as { readonly value: string }).value },
        ok: true as const,
      }),
    stateAdapter,
  });
  const dataBindings = createScheduledDiscoveryBindings();
  const dispatch = (value: string) =>
    dispatchRuntimeComponentEvent({
      dataBindings,
      event: { payload: { value }, sourceNodeId: 'repository', type: 'textInput.valueChange' },
      eventName: 'valueChange',
      executeCapability,
      executionContextId: 'repository-instance',
      invocationScheduler: scheduler,
      node: { id: 'repository', type: 'TextInput' },
      stateAdapter,
    });

  await dispatch('express');
  expect(stateAdapter.get('repository.owner')).toEqual({ data: 'express', ok: true });
  await dispatch('expressjs');
  expect(stateAdapter.get('repository.owner')).toEqual({ data: 'expressjs', ok: true });
  await new Promise((resolve) => setTimeout(resolve, 10));
  expect(stateAdapter.get('repository.discovery')).toEqual({
    data: { value: 'expressjs' },
    ok: true,
  });
  scheduler.dispose();
}

function createScheduledDiscoveryBindings(): ComponentDataBindingRegistry {
  return {
    repository: {
      componentId: 'repository',
      events: {
        valueChange: [
          {
            target: {
              capability: 'state.set',
              input: {
                path: { kind: 'literal', value: 'repository.owner' },
                value: { capability: 'textInput.valueChange', path: 'payload.value' },
              },
            },
          },
          {
            target: {
              capability: 'api.repositories.discover',
              input: { value: { capability: 'textInput.valueChange', path: 'payload.value' } },
              result: 'repositories',
              schedule: { delayMs: 1, kind: 'debounce' },
            },
          },
          {
            target: {
              capability: 'state.set',
              input: {
                path: { kind: 'literal', value: 'repository.discovery' },
                value: { capability: 'api.repositories.discover', result: 'repositories' },
              },
            },
          },
        ],
      },
    },
  };
}
