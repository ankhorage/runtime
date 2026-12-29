import React from 'react';

import type {
  BindingExpression,
  ComponentDataBindingRegistry,
  StateAdapter,
  StatePath,
} from '@ankhorage/contracts';

import { resolveStatePathExpressionSync } from './runtimeBindings.js';

/*** Re-renders a Runtime node when one of its state-backed presentation bindings changes. */
export function useRuntimeStateBindings(args: {
  readonly nodeId: string;
  readonly bindingContext?: Record<string, unknown>;
  readonly dataBindings?: ComponentDataBindingRegistry;
  readonly repeatSource?: BindingExpression;
  readonly stateAdapter?: StateAdapter;
}): void {
  const { bindingContext, dataBindings, nodeId, repeatSource, stateAdapter } = args;
  const pathIdentity = createStatePathIdentity(
    collectStateBindingPaths({
      bindingContext,
      props: findDataBindingProps(dataBindings, nodeId),
      repeatSource,
      stateAdapter,
    }),
  );
  const paths = React.useMemo(() => parseStatePathIdentity(pathIdentity), [pathIdentity]);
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
  readonly props: ComponentDataBindingRegistry[string]['props'] | undefined;
  readonly repeatSource: BindingExpression | undefined;
  readonly bindingContext?: Record<string, unknown>;
  readonly stateAdapter?: StateAdapter;
}): readonly StatePath[] {
  const { bindingContext, props, repeatSource, stateAdapter } = args;
  const paths = [
    ...Object.values(props ?? {}).flatMap((binding) =>
      collectStateExpressionPaths(binding.value, { bindingContext, stateAdapter }),
    ),
    ...(repeatSource
      ? collectStateExpressionPaths(repeatSource, { bindingContext, stateAdapter })
      : []),
  ];
  return [...new Map(paths.map((path) => [serializeStatePath(path), path])).values()].sort(
    (left, right) => serializeStatePath(left).localeCompare(serializeStatePath(right)),
  );
}

function collectStateExpressionPaths(
  expression: BindingExpression,
  context: {
    readonly bindingContext?: Record<string, unknown>;
    readonly stateAdapter?: StateAdapter;
  },
): readonly StatePath[] {
  if ('capability' in expression)
    return expression.capability.startsWith('state.')
      ? [joinStatePath(expression.capability.slice('state.'.length), expression.path)]
      : [];
  if (expression.kind === 'state') {
    const path = resolveStatePathExpressionSync(
      expression.path,
      {
        context: context.bindingContext,
        stateAdapter: context.stateAdapter,
      },
      [],
    );
    return [
      asStateSubscriptionPath(path),
      ...collectStateExpressionPaths(expression.path, context),
    ].filter((value): value is StatePath => value !== undefined);
  }
  if (expression.kind === 'literal') return [];
  if (expression.kind === 'array')
    return expression.items.flatMap((item) => collectStateExpressionPaths(item, context));
  if (expression.kind === 'arrayItem')
    return collectArrayItemStateExpressionPaths(expression, context);
  if (expression.kind === 'filter') return collectFilterStateExpressionPaths(expression, context);
  if (expression.kind === 'project') return collectStateExpressionPaths(expression.source, context);
  if (expression.kind === 'object')
    return Object.values(expression.fields).flatMap((field) =>
      collectStateExpressionPaths(field, context),
    );
  if (expression.kind === 'string')
    return expression.parts.flatMap((part) => collectStateExpressionPaths(part, context));
  if (expression.kind === 'lookup') return collectLookupStateExpressionPaths(expression, context);
  if (expression.kind === 'transform')
    return collectStateExpressionPaths(expression.value, context);
  return [
    ...collectStateExpressionPaths(expression.value, context),
    ...collectStateExpressionPaths(expression.fallback, context),
  ];
}

function collectLookupStateExpressionPaths(
  expression: Extract<BindingExpression, { readonly kind: 'lookup' }>,
  context: {
    readonly bindingContext?: Record<string, unknown>;
    readonly stateAdapter?: StateAdapter;
  },
): readonly StatePath[] {
  return [
    expression.source,
    ...expression.cases.map((entry) => entry.value),
    expression.fallback,
  ].flatMap((part) => collectStateExpressionPaths(part, context));
}

function collectArrayItemStateExpressionPaths(
  expression: Extract<BindingExpression, { readonly kind: 'arrayItem' }>,
  context: {
    readonly bindingContext?: Record<string, unknown>;
    readonly stateAdapter?: StateAdapter;
  },
): readonly StatePath[] {
  return [expression.source, expression.index, ...Object.values(expression.fields ?? {})].flatMap(
    (part) => collectStateExpressionPaths(part, context),
  );
}

/*** Collects state paths used by a filter source, rule values, and rule conditions. */
function collectFilterStateExpressionPaths(
  expression: Extract<BindingExpression, { readonly kind: 'filter' }>,
  context: {
    readonly bindingContext?: Record<string, unknown>;
    readonly stateAdapter?: StateAdapter;
  },
): readonly StatePath[] {
  return [
    ...collectStateExpressionPaths(expression.source, context),
    ...expression.rules.flatMap((rule) => [
      ...collectStateExpressionPaths(rule.value, context),
      ...(rule.when === undefined
        ? []
        : [
            ...collectStateExpressionPaths(rule.when.source, context),
            ...(rule.when.value === undefined
              ? []
              : collectStateExpressionPaths(rule.when.value, context)),
          ]),
    ]),
  ];
}

/*** Combines a static state capability path with its optional projected child path. */
function joinStatePath(capabilityPath: string, valuePath: string | undefined): StatePath {
  return valuePath === undefined
    ? capabilityPath.split('.')
    : [...capabilityPath.split('.'), ...valuePath.split('.')];
}

/*** Converts a resolved serializable state path into the adapter subscription key. */
function asStateSubscriptionPath(value: unknown): StatePath | undefined {
  if (typeof value === 'string' && value.trim().length > 0) return value.split('.');
  return Array.isArray(value) && value.length > 0 && value.every(isNonEmptyString)
    ? value
    : undefined;
}

/*** Serializes a path by segment so dotted state keys retain their distinct identity. */
function serializeStatePath(path: StatePath): string {
  return JSON.stringify(typeof path === 'string' ? path.split('.') : path);
}

/*** Creates a stable subscription identity from complete, segment-preserving state paths. */
function createStatePathIdentity(paths: readonly StatePath[]): string {
  return JSON.stringify(paths.map((path) => (typeof path === 'string' ? path.split('.') : path)));
}

/*** Restores the state-path arrays used by the current effect subscription. */
function parseStatePathIdentity(pathIdentity: string): readonly StatePath[] {
  return JSON.parse(pathIdentity) as readonly StatePath[];
}

/*** Narrows one unknown path segment to a non-empty string. */
function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}
