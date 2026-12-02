import type {
  BindingExpression,
  ComponentDataBindingRegistry,
  StateAdapter,
} from '@ankhorage/contracts';
import React from 'react';

import { resolveRuntimeBindingExpressionSync } from './runtimeBindings.js';

/*** Re-renders a Runtime node when one of its state-backed presentation bindings changes. */
export function useRuntimeStateBindings(args: {
  readonly dataBindings?: ComponentDataBindingRegistry;
  readonly bindingContext?: Record<string, unknown>;
  readonly nodeId: string;
  readonly repeatSource?: BindingExpression;
  readonly stateAdapter?: StateAdapter;
}): void {
  const { bindingContext, dataBindings, nodeId, repeatSource, stateAdapter } = args;
  const paths = React.useMemo(
    () =>
      collectStateBindingPaths({
        bindingContext,
        props: findDataBindingProps(dataBindings, nodeId),
        repeatSource,
        stateAdapter,
      }),
    [bindingContext, dataBindings, nodeId, repeatSource, stateAdapter],
  );
  const [, setVersion] = React.useState(0);

  React.useEffect(() => {
    if (stateAdapter === undefined || paths.length === 0) return undefined;

    const subscriptions = paths.flatMap((path) => {
      const result = stateAdapter.subscribe(path, () => {
        setVersion((version) => version + 1);
      });
      return result.ok ? [result.data] : [];
    });

    return () => {
      for (const subscription of subscriptions) void subscription.unsubscribe();
    };
  }, [paths, stateAdapter]);
}

function findDataBindingProps(
  dataBindings: ComponentDataBindingRegistry | undefined,
  nodeId: string,
): ComponentDataBindingRegistry[string]['props'] | undefined {
  return Object.values(dataBindings ?? {}).find((binding) => binding.componentId === nodeId)?.props;
}

function collectStateBindingPaths(args: {
  readonly bindingContext?: Record<string, unknown>;
  readonly props: ComponentDataBindingRegistry[string]['props'] | undefined;
  readonly repeatSource: BindingExpression | undefined;
  readonly stateAdapter?: StateAdapter;
}): readonly string[] {
  const { bindingContext, props, repeatSource, stateAdapter } = args;
  const paths = [
    ...Object.values(props ?? {}).flatMap((binding) =>
      collectStateExpressionPaths(binding.value, { bindingContext, stateAdapter }),
    ),
    ...(repeatSource
      ? collectStateExpressionPaths(repeatSource, { bindingContext, stateAdapter })
      : []),
  ];
  return [...new Set(paths)].sort();
}

function collectStateExpressionPaths(
  expression: BindingExpression,
  context: {
    readonly bindingContext?: Record<string, unknown>;
    readonly stateAdapter?: StateAdapter;
  },
): readonly string[] {
  if ('capability' in expression)
    return expression.capability.startsWith('state.')
      ? [joinStatePath(expression.capability.slice('state.'.length), expression.path)]
      : [];
  if (expression.kind === 'state') {
    const path = resolveRuntimeBindingExpressionSync(expression.path, {
      context: context.bindingContext,
      stateAdapter: context.stateAdapter,
    });
    return [
      asStateSubscriptionPath(path),
      ...collectStateExpressionPaths(expression.path, context),
    ].filter((value): value is string => value !== undefined);
  }
  if (expression.kind === 'literal') return [];
  if (expression.kind === 'array')
    return expression.items.flatMap((item) => collectStateExpressionPaths(item, context));
  if (expression.kind === 'object')
    return Object.values(expression.fields).flatMap((field) =>
      collectStateExpressionPaths(field, context),
    );
  if (expression.kind === 'lookup')
    return [
      ...collectStateExpressionPaths(expression.source, context),
      ...expression.cases.flatMap((entry) => collectStateExpressionPaths(entry.value, context)),
      ...collectStateExpressionPaths(expression.fallback, context),
    ];
  if (expression.kind === 'transform')
    return collectStateExpressionPaths(expression.value, context);
  return [
    ...collectStateExpressionPaths(expression.value, context),
    ...collectStateExpressionPaths(expression.fallback, context),
  ];
}

/*** Combines a static state capability path with its optional projected child path. */
function joinStatePath(capabilityPath: string, valuePath: string | undefined): string {
  return valuePath === undefined ? capabilityPath : `${capabilityPath}.${valuePath}`;
}

/*** Converts a resolved serializable state path into the adapter subscription key. */
function asStateSubscriptionPath(value: unknown): string | undefined {
  if (typeof value === 'string' && value.trim().length > 0) return value;
  return Array.isArray(value) && value.length > 0 && value.every(isNonEmptyString)
    ? value.join('.')
    : undefined;
}

/*** Narrows one unknown path segment to a non-empty string. */
function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}
