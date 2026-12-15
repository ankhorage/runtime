import { expect, it } from 'bun:test';

import type { ComponentDataBindingRegistry, UiNode } from '@ankhorage/contracts';

import {
  createComponentEventFromHandlerArgs,
  dispatchRuntimeComponentEvent,
} from './runtimeActionRegistry';
import { composeRuntimeCapabilityExecutor } from './runtimeCapabilityExecutor';
import { createRuntimeInvocationSchedulingContext } from './runtimeInvocationScheduling';
import { createRuntimeMemoryStateAdapter } from './runtimeStateAdapter';

const node: UiNode = { id: 'sign-in', type: 'SignInForm' };

const debouncedOwnerBindings = {
  owner: {
    componentId: 'owner',
    events: {
      changeText: [
        {
          target: {
            capability: 'state.set',
            input: {
              path: { kind: 'literal', value: 'owner' },
              value: { capability: 'textInput.changeText', path: 'payload.value' },
            },
          },
        },
        {
          target: {
            capability: 'repository.discover',
            input: { source: { capability: 'state.owner' } },
            result: 'discovery',
            schedule: { delayMs: 5, kind: 'debounce' },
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

it('runs preceding actions immediately and debounces the invocation with its dependent result action', async () => {
  const stateAdapter = createRuntimeMemoryStateAdapter();
  const scheduling = createRuntimeInvocationSchedulingContext();
  const calls: unknown[] = [];
  const executeCapability = composeRuntimeCapabilityExecutor({
    capabilityExecutor: ({ capability, input }) => {
      if (capability === 'repository.discover') {
        calls.push(input);
        return Promise.resolve({ data: { repositories: ['expressjs'] }, ok: true });
      }
      return Promise.resolve({ data: null, ok: true });
    },
    stateAdapter,
  });
  const dispatch = (value: string) =>
    dispatchRuntimeComponentEvent({
      dataBindings: debouncedOwnerBindings,
      event: { payload: { value }, sourceNodeId: 'owner', type: 'textInput.changeText' },
      eventName: 'changeText',
      executeCapability,
      invocationSchedulingContext: scheduling,
      node: { id: 'owner', type: 'TextInput' },
      stateAdapter,
    });

  const first = dispatch('express');
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(stateAdapter.get('owner')).toEqual({ data: 'express', ok: true });
  const second = dispatch('expressjs');
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(stateAdapter.get('owner')).toEqual({ data: 'expressjs', ok: true });
  await Promise.all([first, second]);

  expect(calls).toEqual([{ source: 'expressjs' }]);
  expect(stateAdapter.get('repositories')).toEqual({
    data: { repositories: ['expressjs'] },
    ok: true,
  });
  scheduling.dispose();
});
