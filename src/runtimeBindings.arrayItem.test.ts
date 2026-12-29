import { expect, it } from 'bun:test';

import type { BindingExpression, BindingValue } from '@ankhorage/contracts';

import {
  resolveRuntimeBindingExpression,
  resolveRuntimeBindingExpressionSync,
} from './runtimeBindings';
import { createRuntimeRepeatBindingContext } from './runtimeRepeat';

it('selects, removes and edits one destination without changing sibling records or fields', async () => {
  const destinations = [
    { connectionId: 'a', targetId: 'one', text: 'First' },
    { connectionId: 'b', targetId: 'two', text: 'Second' },
    { connectionId: 'c', targetId: 'three', text: 'Third' },
  ] as const;
  const context = {
    context: createRuntimeRepeatBindingContext({
      baseContext: { retained: true },
      index: 1,
      item: destinations[1],
    }),
  };
  const base = {
    kind: 'arrayItem',
    source: { kind: 'literal', value: destinations },
    index: { capability: 'runtime.repeat.index' },
  } as const;
  const cases: readonly [BindingExpression, BindingValue | undefined][] = [
    [{ ...base, operation: 'select' }, destinations[1]],
    [{ ...base, operation: 'remove' }, [destinations[0], destinations[2]]],
    [
      { ...base, operation: 'edit', fields: { text: { kind: 'literal', value: 'Updated' } } },
      [destinations[0], { ...destinations[1], text: 'Updated' }, destinations[2]],
    ],
  ];

  for (const [expression, expected] of cases) {
    expect(resolveRuntimeBindingExpressionSync(expression, context)).toEqual(expected);
    expect(await resolveRuntimeBindingExpression(expression, context)).toEqual(expected);
  }
  expect(context.context).toMatchObject({
    item: destinations[1],
    retained: true,
    runtime: { repeat: { index: 1, item: destinations[1] } },
  });
  expect(destinations[1].text).toBe('Second');
});

it('does not return an array edit for an invalid index or non-record target', async () => {
  const source = { kind: 'literal', value: [{ id: 'a' }, 'not a record'] } as const;
  const invalidIndices = [-1, 2, 0.5, '1'];
  for (const index of invalidIndices) {
    const expression: BindingExpression = {
      kind: 'arrayItem',
      source,
      index: { kind: 'literal', value: index },
      operation: 'remove',
    };
    expect(resolveRuntimeBindingExpressionSync(expression, {})).toBeUndefined();
    expect(await resolveRuntimeBindingExpression(expression, {})).toBeUndefined();
  }
  const edit: BindingExpression = {
    kind: 'arrayItem',
    source,
    index: { kind: 'literal', value: 1 },
    operation: 'edit',
    fields: { text: { kind: 'literal', value: 'Updated' } },
  };
  expect(resolveRuntimeBindingExpressionSync(edit, {})).toBeUndefined();
  expect(await resolveRuntimeBindingExpression(edit, {})).toBeUndefined();
});
