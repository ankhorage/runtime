import type { ComponentDataBindingRegistry, UiNode } from '@ankhorage/contracts';
import { expect, it } from 'bun:test';

import {
  createComponentEventFromHandlerArgs,
  dispatchRuntimeComponentEvent,
} from './runtimeActionRegistry';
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
    payload: { values: { email: 'ada@example.com' } },
    sourceNodeId: 'sign-in',
    type: 'signInForm.submit',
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
