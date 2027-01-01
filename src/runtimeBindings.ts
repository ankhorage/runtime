import type {
  BindingArrayExistenceRule,
  BindingArrayFilterRule,
  BindingCapabilityReference,
  BindingCollectionItemEnrichment,
  BindingCondition,
  BindingExpression,
  BindingInputMap,
  BindingInvocation,
  BindingLifecycleState,
  BindingValue,
  BindingValueTransform,
  ComponentDataBindingRegistry,
  ComponentEventDto,
  DataOperationFailureOutcome,
  DataSourceDiagnostic,
  PropBinding,
  StateAdapter,
  UiNode,
} from '@ankhorage/contracts';
import type { Capability } from '@ankhorage/contracts/capability';
import { isRecord } from '@ankhorage/utility/object';

import { hasOnlyMaterializedCapabilities } from './features/bindingInputs/hasOnlyMaterializedCapabilities.js';

export type RuntimeBindingResultCache = Readonly<Record<string, BindingValue | undefined>>;
export type RuntimeBindingResultLifecycle = Readonly<Record<string, BindingLifecycleState>>;
export type RuntimeBindingResultWriter = (slot: string, value: BindingValue | undefined) => void;

export interface RuntimeCapabilityExecutionArgs {
  readonly capability: Capability['id'];
  readonly event?: ComponentEventDto<string, object>;
  readonly input?: BindingValue;
  readonly node?: UiNode;
  readonly signal?: AbortSignal;
}

/** Public, sanitized detail values that a declared API failure may expose to a binding. */
export type RuntimeOperationFailureDetail = Readonly<
  Record<string, number | readonly DataOperationFailureOutcome[] | readonly number[] | string>
>;

/** A failed capability result may carry only a caller-safe, declared failure detail. */
export interface RuntimeCapabilityFailureResult<
  TFailureDetail extends RuntimeOperationFailureDetail = RuntimeOperationFailureDetail,
> {
  readonly diagnostics: readonly DataSourceDiagnostic[];
  readonly ok: false;
  readonly failureDetail?: TFailureDetail;
}

export type RuntimeCapabilityExecutionResult<
  TFailureDetail extends RuntimeOperationFailureDetail = RuntimeOperationFailureDetail,
> =
  | RuntimeCapabilityFailureResult<TFailureDetail>
  | {
      readonly data: BindingValue;
      readonly ok: true;
      readonly diagnostics?: readonly DataSourceDiagnostic[];
    };

export type RuntimeCapabilityExecutor = (
  args: RuntimeCapabilityExecutionArgs,
) => Promise<RuntimeCapabilityExecutionResult>;

export interface RuntimeBindingResolutionContext {
  readonly capabilityValues?: Readonly<Record<string, BindingValue | undefined>>;
  readonly context?: Record<string, unknown>;
  readonly dataBindings?: ComponentDataBindingRegistry;
  readonly event?: ComponentEventDto<string, object>;
  readonly executeCapability?: RuntimeCapabilityExecutor;
  readonly resultLifecycle?: RuntimeBindingResultLifecycle;
  readonly resultSlots?: RuntimeBindingResultCache;
  readonly stateAdapter?: StateAdapter;
  readonly writeResultSlot?: RuntimeBindingResultWriter;
}

export interface RuntimeBindingResolutionArgs extends RuntimeBindingResolutionContext {
  readonly node: UiNode;
  readonly props: Record<string, unknown>;
}

export interface RuntimeBindingResolutionResult {
  readonly diagnostics: readonly DataSourceDiagnostic[];
  readonly props: Record<string, unknown>;
}

/*** Resolves every property binding through the canonical expression boundary. */
export async function resolveRuntimeBindingsAsync(
  args: RuntimeBindingResolutionArgs,
): Promise<RuntimeBindingResolutionResult> {
  const { props, diagnostics, bindings } = prepareRuntimeBindingResolution(args);
  for (const [name, binding] of bindings) {
    const value = await resolveRuntimeBindingValue(binding, args, diagnostics);
    if (value !== undefined) props[name] = value;
  }

  return { props, diagnostics };
}

/*** Resolves property bindings using only already materialized capability values. */
export function resolveRuntimeBindings(
  args: RuntimeBindingResolutionArgs,
): RuntimeBindingResolutionResult {
  const { props, diagnostics, bindings } = prepareRuntimeBindingResolution(args);
  for (const [name, binding] of bindings) {
    const value = resolveRuntimeBindingValueSync(binding, args, diagnostics);
    if (value !== undefined) props[name] = value;
  }

  return { props, diagnostics };
}

/*** Prepare the caller-owned property copy, diagnostics and authored binding entries. */
function prepareRuntimeBindingResolution(args: RuntimeBindingResolutionArgs) {
  const diagnostics: DataSourceDiagnostic[] = [];
  return {
    props: { ...args.props },
    diagnostics,
    bindings: Object.entries(args.dataBindings?.[args.node.id]?.props ?? {}),
  };
}

/*** Resolves one recursive Contracts expression, executing a capability only when needed. */
export async function resolveRuntimeBindingExpression(
  expression: BindingExpression,
  context: RuntimeBindingResolutionContext,
  diagnostics: DataSourceDiagnostic[] = [],
): Promise<BindingValue | undefined> {
  if (isCapabilityReference(expression)) {
    return resolveCapabilityReferenceAsync(expression, context, diagnostics);
  }
  if (expression.kind === 'state')
    return resolveStateExpressionAsync(expression.path, context, diagnostics);
  if (expression.kind === 'literal') return expression.value;
  if (expression.kind === 'array') return resolveArrayAsync(expression.items, context, diagnostics);
  if (expression.kind === 'arrayItem')
    return resolveArrayItemAsync(expression, context, diagnostics);
  if (expression.kind === 'filter')
    return resolveBindingArrayFilterAsync(expression, context, diagnostics);
  if (expression.kind === 'project')
    return projectBindingArray(
      await resolveRuntimeBindingExpression(expression.source, context, diagnostics),
      expression.fields,
      expression.fallbacks,
    );
  if (expression.kind === 'object')
    return resolveObjectAsync(expression.fields, context, diagnostics);
  if (expression.kind === 'string') {
    return composeBindingString(
      await Promise.all(
        expression.parts.map((part) => resolveRuntimeBindingExpression(part, context, diagnostics)),
      ),
    );
  }
  if (expression.kind === 'lookup') {
    const source = await resolveRuntimeBindingExpression(expression.source, context, diagnostics);
    return resolveRuntimeBindingExpression(
      selectLookupExpression(expression, source),
      context,
      diagnostics,
    );
  }
  if (expression.kind === 'transform') {
    return applyBindingValueTransforms(
      await resolveRuntimeBindingExpression(expression.value, context, diagnostics),
      expression.transforms,
    );
  }

  const value = await resolveRuntimeBindingExpression(expression.value, context, diagnostics);
  return value === undefined
    ? resolveRuntimeBindingExpression(expression.fallback, context, diagnostics)
    : value;
}

/*** Resolves one expression without side effects for synchronous rendering. */
export function resolveRuntimeBindingExpressionSync(
  expression: BindingExpression,
  context: RuntimeBindingResolutionContext,
  diagnostics: DataSourceDiagnostic[] = [],
): BindingValue | undefined {
  if (isCapabilityReference(expression))
    return resolveCapabilityReferenceSync(expression, context, diagnostics);
  if (expression.kind === 'state')
    return resolveStateExpressionSync(expression.path, context, diagnostics);
  if (expression.kind === 'literal') return expression.value;
  if (expression.kind === 'array') return resolveArraySync(expression.items, context, diagnostics);
  if (expression.kind === 'arrayItem')
    return resolveArrayItemSync(expression, context, diagnostics);
  if (expression.kind === 'filter')
    return resolveBindingArrayFilterSync(expression, context, diagnostics);
  if (expression.kind === 'project')
    return projectBindingArray(
      resolveRuntimeBindingExpressionSync(expression.source, context, diagnostics),
      expression.fields,
      expression.fallbacks,
    );
  if (expression.kind === 'object')
    return resolveObjectSync(expression.fields, context, diagnostics);
  if (expression.kind === 'string') {
    return composeBindingString(
      expression.parts.map((part) =>
        resolveRuntimeBindingExpressionSync(part, context, diagnostics),
      ),
    );
  }
  if (expression.kind === 'lookup') {
    const source = resolveRuntimeBindingExpressionSync(expression.source, context, diagnostics);
    return resolveRuntimeBindingExpressionSync(
      selectLookupExpression(expression, source),
      context,
      diagnostics,
    );
  }
  if (expression.kind === 'transform') {
    return applyBindingValueTransforms(
      resolveRuntimeBindingExpressionSync(expression.value, context, diagnostics),
      expression.transforms,
    );
  }

  const value = resolveRuntimeBindingExpressionSync(expression.value, context, diagnostics);
  return value === undefined
    ? resolveRuntimeBindingExpressionSync(expression.fallback, context, diagnostics)
    : value;
}

/*** Select the authored lookup case by primitive identity, retaining the declared fallback. */
function selectLookupExpression(
  expression: Extract<BindingExpression, { readonly kind: 'lookup' }>,
  source: BindingValue | undefined,
): BindingExpression {
  return expression.cases.find((entry) => entry.key === source)?.value ?? expression.fallback;
}

/*** Resolves a property binding expression. */
export function resolveRuntimeBindingValue(
  binding: PropBinding,
  context: RuntimeBindingResolutionContext,
  diagnostics: DataSourceDiagnostic[] = [],
): Promise<BindingValue | undefined> {
  return resolveRuntimeBindingValueAsync(binding, context, diagnostics);
}

/*** Resolves a prop value or the expression declared for its current result lifecycle. */
async function resolveRuntimeBindingValueAsync(
  binding: PropBinding,
  context: RuntimeBindingResolutionContext,
  diagnostics: DataSourceDiagnostic[],
): Promise<BindingValue | undefined> {
  const value = await resolveRuntimeBindingExpression(binding.value, context, diagnostics);
  if (value !== undefined) return value;
  const lifecycleState = resolveRuntimeBindingLifecycleState(binding.value, context);
  return lifecycleState === undefined
    ? undefined
    : resolveRuntimeBindingLifecycleValueAsync(binding, lifecycleState, context, diagnostics);
}

/*** Resolves the expression declared for the result's current lifecycle state. */
async function resolveRuntimeBindingLifecycleValueAsync(
  binding: PropBinding,
  lifecycleState: BindingLifecycleState,
  context: RuntimeBindingResolutionContext,
  diagnostics: DataSourceDiagnostic[],
): Promise<BindingValue | undefined> {
  const behavior = binding[lifecycleState];
  return behavior?.state === lifecycleState && behavior.value !== undefined
    ? resolveRuntimeBindingExpression(behavior.value, context, diagnostics)
    : undefined;
}

/*** Resolves a property binding expression without executing a capability. */
export function resolveRuntimeBindingValueSync(
  binding: PropBinding,
  context: RuntimeBindingResolutionContext,
  diagnostics: DataSourceDiagnostic[] = [],
): BindingValue | undefined {
  const value = resolveRuntimeBindingExpressionSync(binding.value, context, diagnostics);
  if (value !== undefined) return value;
  const lifecycleState = resolveRuntimeBindingLifecycleState(binding.value, context);
  return lifecycleState === undefined
    ? undefined
    : resolveRuntimeBindingLifecycleValueSync(binding, lifecycleState, context, diagnostics);
}

/*** Resolves the expression declared for the result's current lifecycle state without side effects. */
function resolveRuntimeBindingLifecycleValueSync(
  binding: PropBinding,
  lifecycleState: BindingLifecycleState,
  context: RuntimeBindingResolutionContext,
  diagnostics: DataSourceDiagnostic[],
): BindingValue | undefined {
  const behavior = binding[lifecycleState];
  return behavior?.state === lifecycleState && behavior.value !== undefined
    ? resolveRuntimeBindingExpressionSync(behavior.value, context, diagnostics)
    : undefined;
}

/*** Finds the single result lifecycle governing an unavailable binding expression. */
function resolveRuntimeBindingLifecycleState(
  expression: BindingExpression,
  context: RuntimeBindingResolutionContext,
): BindingLifecycleState | undefined {
  const lifecycleStates = new Set(
    collectRuntimeBindingResultSlots(expression)
      .map(
        (slot) =>
          context.resultLifecycle?.[slot] ??
          (Object.hasOwn(context.resultSlots ?? {}, slot) ? 'empty' : undefined),
      )
      .filter((state): state is BindingLifecycleState => state !== undefined),
  );
  return lifecycleStates.size === 1 ? [...lifecycleStates][0] : undefined;
}

/*** Collects result slots referenced by a portable expression. */
function collectRuntimeBindingResultSlots(expression: BindingExpression): readonly string[] {
  if (isCapabilityReference(expression))
    return expression.result === undefined ? [] : [expression.result];
  if (expression.kind === 'state' || expression.kind === 'literal') return [];
  if (expression.kind === 'array')
    return expression.items.flatMap((item) => collectRuntimeBindingResultSlots(item));
  if (expression.kind === 'arrayItem')
    return [expression.source, expression.index, ...Object.values(expression.fields ?? {})].flatMap(
      collectRuntimeBindingResultSlots,
    );
  if (expression.kind === 'filter')
    return [
      ...collectRuntimeBindingResultSlots(expression.source),
      ...expression.rules.flatMap((rule) => [
        ...collectRuntimeBindingResultSlots(rule.value),
        ...(rule.when === undefined ? [] : collectRuntimeBindingConditionResultSlots(rule.when)),
      ]),
      ...(expression.existence ?? []).flatMap((rule) =>
        rule.when === undefined ? [] : collectRuntimeBindingConditionResultSlots(rule.when),
      ),
    ];
  if (expression.kind === 'project') return collectRuntimeBindingResultSlots(expression.source);
  if (expression.kind === 'transform') return collectRuntimeBindingResultSlots(expression.value);
  if (expression.kind === 'object')
    return Object.values(expression.fields).flatMap((field) =>
      collectRuntimeBindingResultSlots(field),
    );
  if (expression.kind === 'string')
    return expression.parts.flatMap((part) => collectRuntimeBindingResultSlots(part));
  if (expression.kind === 'lookup')
    return [
      ...collectRuntimeBindingResultSlots(expression.source),
      ...collectRuntimeBindingResultSlots(expression.fallback),
      ...expression.cases.flatMap((entry) => collectRuntimeBindingResultSlots(entry.value)),
    ];
  return [
    ...collectRuntimeBindingResultSlots(expression.value),
    ...collectRuntimeBindingResultSlots(expression.fallback),
  ];
}

/*** Collects result slots used while evaluating one portable condition. */
function collectRuntimeBindingConditionResultSlots(condition: BindingCondition): readonly string[] {
  return [
    ...collectRuntimeBindingResultSlots(condition.source),
    ...(condition.value === undefined ? [] : collectRuntimeBindingResultSlots(condition.value)),
  ];
}

/*** Evaluates one portable condition without executing a capability. */
export function matchesRuntimeBindingCondition(
  condition: BindingCondition | undefined,
  context: RuntimeBindingResolutionContext,
  diagnostics: DataSourceDiagnostic[] = [],
): boolean {
  if (condition === undefined) return true;
  const source = resolveRuntimeBindingExpressionSync(condition.source, context, diagnostics);
  const value =
    condition.value === undefined
      ? undefined
      : resolveRuntimeBindingExpressionSync(condition.value, context, diagnostics);
  return matchesResolvedBindingCondition(condition, source, value);
}

/*** Evaluates one portable condition, resolving each operand at most once. */
async function matchesRuntimeBindingConditionAsync(
  condition: BindingCondition | undefined,
  context: RuntimeBindingResolutionContext,
  diagnostics: DataSourceDiagnostic[] = [],
): Promise<boolean> {
  if (condition === undefined) return true;
  const source = await resolveRuntimeBindingExpression(condition.source, context, diagnostics);
  const value =
    condition.value === undefined
      ? undefined
      : await resolveRuntimeBindingExpression(condition.value, context, diagnostics);
  return matchesResolvedBindingCondition(condition, source, value);
}

/*** Resolves an invocation input map recursively. */
export function resolveBindingInputMap(
  input: BindingInputMap | undefined,
  context: RuntimeBindingResolutionContext,
  diagnostics: DataSourceDiagnostic[] = [],
): Promise<BindingValue | undefined> {
  return input === undefined
    ? Promise.resolve(undefined)
    : resolveObjectAsync(input, context, diagnostics);
}

/*** Resolves an invocation input map without executing a capability. */
export function resolveBindingInputMapSync(
  input: BindingInputMap | undefined,
  context: RuntimeBindingResolutionContext,
  diagnostics: DataSourceDiagnostic[] = [],
): BindingValue | undefined {
  return input === undefined ? undefined : resolveObjectSync(input, context, diagnostics);
}

/*** Invokes one capability, enriches its successful collection result, and records its declared slot. */
export async function executeRuntimeBindingInvocation(
  invocation: BindingInvocation,
  context: RuntimeBindingResolutionContext,
  args: Pick<RuntimeCapabilityExecutionArgs, 'event' | 'node' | 'signal'> = {},
  diagnostics: DataSourceDiagnostic[] = [],
): Promise<RuntimeCapabilityExecutionResult | undefined> {
  if (context.executeCapability === undefined) {
    diagnostics.push(createMissingCapabilityExecutorDiagnostic(invocation.capability));
    return undefined;
  }

  const input = canResolveInputSynchronously(invocation, context)
    ? resolveStateMutationBindingInputMapSync(invocation, context, diagnostics)
    : await (preservesStatePath(invocation.capability)
        ? resolveStateMutationBindingInputMap(invocation.input, context, diagnostics)
        : resolveBindingInputMap(invocation.input, context, diagnostics));
  if (args.signal?.aborted) return undefined;
  const result = await context.executeCapability({
    capability: invocation.capability,
    input,
    ...args,
  });
  diagnostics.push(...(result.diagnostics ?? []));

  if (!result.ok) return result;

  const data =
    invocation.enrich === undefined
      ? result.data
      : await enrichRuntimeBindingInvocationCollectionAsync({
          context,
          diagnostics,
          enrichment: invocation.enrich,
          executionArgs: args,
          result: result.data,
        });
  const enrichedResult = { ...result, data };

  if (!args.signal?.aborted && invocation.result !== undefined) {
    context.writeResultSlot?.(invocation.result, data);
  }

  return enrichedResult;
}

/***
 * A local state mutation whose input needs no capability execution reaches the StateAdapter before
 * the callback that raised it returns, so a controlled component reads its new value in that turn.
 */
function canResolveInputSynchronously(
  invocation: BindingInvocation,
  context: RuntimeBindingResolutionContext,
): boolean {
  return (
    (preservesStatePath(invocation.capability) || invocation.capability === 'state.update') &&
    hasOnlyMaterializedCapabilities(
      invocation.input,
      (reference) => resolveCapabilityReferenceSync(reference, context, [], false) !== undefined,
    )
  );
}

/*** Set and delete address state by path segments, which must not collapse while resolving. */
function preservesStatePath(capability: BindingInvocation['capability']): boolean {
  return capability === 'state.set' || capability === 'state.delete';
}

/*** Synchronous counterpart of the state-mutation and input-map resolution. */
function resolveStateMutationBindingInputMapSync(
  invocation: BindingInvocation,
  context: RuntimeBindingResolutionContext,
  diagnostics: DataSourceDiagnostic[],
): BindingValue | undefined {
  return invocation.input === undefined
    ? undefined
    : resolveObjectSync(
        invocation.input,
        context,
        diagnostics,
        preservesStatePath(invocation.capability),
      );
}

/*** Enriches each result collection item sequentially while retaining the result shape and source records. */
async function enrichRuntimeBindingInvocationCollectionAsync(args: {
  readonly context: RuntimeBindingResolutionContext;
  readonly diagnostics: DataSourceDiagnostic[];
  readonly enrichment: BindingCollectionItemEnrichment;
  readonly executionArgs: Pick<RuntimeCapabilityExecutionArgs, 'event' | 'node' | 'signal'>;
  readonly result: BindingValue;
}): Promise<BindingValue> {
  const collection = applyRuntimeBindingDataPath(args.result, args.enrichment.path);
  if (!isRuntimeBindingArray(collection)) {
    args.diagnostics.push({
      code: 'invalid-config',
      message: `Collection enrichment path '${args.enrichment.path}' must resolve to an array.`,
      severity: 'error',
    });
    return args.result;
  }

  const items: BindingValue[] = [];
  for (const item of collection) {
    if (args.executionArgs.signal?.aborted) return args.result;
    items.push(await enrichRuntimeBindingInvocationItemAsync({ ...args, item }));
  }

  return replaceRuntimeBindingDataPath(args.result, args.enrichment.path, items);
}

/*** Reads one collection item through the invocation boundary without replacing the source item. */
async function enrichRuntimeBindingInvocationItemAsync(args: {
  readonly context: RuntimeBindingResolutionContext;
  readonly diagnostics: DataSourceDiagnostic[];
  readonly enrichment: BindingCollectionItemEnrichment;
  readonly executionArgs: Pick<RuntimeCapabilityExecutionArgs, 'event' | 'node' | 'signal'>;
  readonly item: BindingValue;
  readonly result: BindingValue;
}): Promise<BindingValue> {
  try {
    const result = await executeRuntimeBindingInvocation(
      args.enrichment.item,
      {
        ...args.context,
        capabilityValues: {
          ...args.context.capabilityValues,
          'runtime.repeat.item': args.item,
        },
        writeResultSlot: () => undefined,
      },
      args.executionArgs,
      args.diagnostics,
    );
    if (!result?.ok || !isRuntimeBindingRecord(args.item)) return args.item;
    return args.enrichment.targetPath === undefined
      ? { ...args.item, [args.enrichment.item.result ?? '']: result.data }
      : addRuntimeBindingRecordDataPath(args.item, args.enrichment.targetPath, result.data);
  } catch {
    if (args.executionArgs.signal?.aborted) return args.item;
    args.diagnostics.push({
      code: 'adapter-error',
      message: `Capability '${args.enrichment.item.capability}' could not be completed. Please try again.`,
      severity: 'error',
    });
    return args.item;
  }
}

/*** Adds a value at a safe nested record path only when every parent record already exists. */
function addRuntimeBindingRecordDataPath(
  value: Readonly<Record<string, BindingValue>>,
  path: string,
  replacement: BindingValue,
): BindingValue {
  const [head, ...tail] = path.split('.');
  if (head === undefined || !isSafeRuntimeBindingTargetPathSegment(head)) return value;
  if (tail.length === 0) return { ...value, [head]: replacement };

  const current = value[head];
  if (current === undefined || !isRuntimeBindingRecord(current)) return value;
  const nested = addRuntimeBindingRecordDataPath(current, tail.join('.'), replacement);
  return nested === current ? value : { ...value, [head]: nested };
}

/*** Accepts non-empty object keys that cannot address JavaScript prototype properties. */
function isSafeRuntimeBindingTargetPathSegment(segment: string): boolean {
  return (
    segment.length > 0 &&
    segment !== '__proto__' &&
    segment !== 'constructor' &&
    segment !== 'prototype'
  );
}

/*** Replaces an existing dotted data path without creating or removing parent values. */
function replaceRuntimeBindingDataPath(
  value: BindingValue,
  path: string,
  replacement: readonly BindingValue[],
): BindingValue {
  if (path.length === 0) return [...replacement];
  const [head, ...tail] = path.split('.');
  if (head === undefined) return value;
  if (isRuntimeBindingArray(value)) {
    const index = /^(0|[1-9]\\d*)$/.test(head) ? Number(head) : undefined;
    if (index === undefined || value[index] === undefined) return value;
    return value.map((entry, entryIndex) =>
      entryIndex === index
        ? replaceRuntimeBindingDataPath(entry, tail.join('.'), replacement)
        : entry,
    );
  }
  if (!isRuntimeBindingRecord(value) || !Object.hasOwn(value, head)) return value;
  const current = value[head];
  if (current === undefined) return value;
  return {
    ...value,
    [head]: replaceRuntimeBindingDataPath(current, tail.join('.'), replacement),
  };
}

/*** Narrows a serializable binding value to a record with serializable fields. */
function isRuntimeBindingRecord(
  value: BindingValue,
): value is Readonly<Record<string, BindingValue>> {
  return isRecord(value);
}

/*** Narrows a serializable binding value to an array with serializable entries. */
function isRuntimeBindingArray(value: BindingValue | undefined): value is readonly BindingValue[] {
  return Array.isArray(value);
}

/*** Applies a dotted path to a serializable binding value. */
export function applyRuntimeBindingDataPath(
  value: BindingValue | undefined,
  path: string | undefined,
): BindingValue | undefined {
  return path === undefined ? value : asBindingValue(readPath(value, path));
}

function isCapabilityReference(
  expression: BindingExpression,
): expression is BindingCapabilityReference {
  return 'capability' in expression;
}

async function resolveCapabilityReferenceAsync(
  reference: BindingCapabilityReference,
  context: RuntimeBindingResolutionContext,
  diagnostics: DataSourceDiagnostic[],
): Promise<BindingValue | undefined> {
  const cached = resolveCapabilityReferenceSync(reference, context, diagnostics, false);
  if (cached !== undefined || reference.result !== undefined) return cached;
  if (context.executeCapability === undefined) return cached;

  const result = await context.executeCapability({ capability: reference.capability });
  diagnostics.push(...(result.diagnostics ?? []));
  return result.ok ? applyRuntimeBindingDataPath(result.data, reference.path) : undefined;
}

function resolveCapabilityReferenceSync(
  reference: BindingCapabilityReference,
  context: RuntimeBindingResolutionContext,
  diagnostics: DataSourceDiagnostic[],
  reportMissing = true,
): BindingValue | undefined {
  const value =
    reference.result === undefined
      ? resolveReadableCapability(reference.capability, context)
      : context.resultSlots?.[reference.result];
  if (
    value === undefined &&
    reference.result !== undefined &&
    reportMissing &&
    context.resultLifecycle?.[reference.result] === undefined
  ) {
    diagnostics.push({
      code: 'missing-adapter',
      message: `Result slot '${reference.result}' is not available.`,
      severity: 'error',
    });
  }
  return applyRuntimeBindingDataPath(value, reference.path);
}

function resolveReadableCapability(
  capability: string,
  context: RuntimeBindingResolutionContext,
): BindingValue | undefined {
  const explicit = context.capabilityValues?.[capability];
  if (explicit !== undefined) return explicit;
  if (capability.startsWith('context.'))
    return asBindingValue(readPath(context.context, capability.slice(8)));
  if (context.event?.type === capability) return asBindingValue(context.event);
  if (capability.startsWith('state.')) {
    const result = context.stateAdapter?.get(capability.slice(6));
    return result?.ok ? asBindingValue(result.data) : undefined;
  }
  return asBindingValue(readPath(context.context, capability));
}

/*** Resolves a dynamic state path before reading it through the configured StateAdapter. */
async function resolveStateExpressionAsync(
  pathExpression: BindingExpression,
  context: RuntimeBindingResolutionContext,
  diagnostics: DataSourceDiagnostic[],
): Promise<BindingValue | undefined> {
  const path = asStatePath(
    await resolveStatePathExpressionAsync(pathExpression, context, diagnostics),
  );
  const result = path === undefined ? undefined : context.stateAdapter?.get(path);
  return result?.ok ? asBindingValue(result.data) : undefined;
}

/*** Resolves an already materialized dynamic state path without side effects. */
function resolveStateExpressionSync(
  pathExpression: BindingExpression,
  context: RuntimeBindingResolutionContext,
  diagnostics: DataSourceDiagnostic[],
): BindingValue | undefined {
  const path = asStatePath(resolveStatePathExpressionSync(pathExpression, context, diagnostics));
  const result = path === undefined ? undefined : context.stateAdapter?.get(path);
  return result?.ok ? asBindingValue(result.data) : undefined;
}

/*** Narrows a resolved binding value to the portable StateAdapter path input. */
function asStatePath(value: BindingValue | undefined): readonly string[] | string | undefined {
  if (typeof value === 'string' && value.trim().length > 0) return value;
  return Array.isArray(value) && value.length > 0 && value.every(isNonEmptyString)
    ? value
    : undefined;
}

/*** Narrows one serializable binding value to a non-empty path segment. */
function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

/*** Resolves a state path without allowing unresolved array segments to collapse it. */
async function resolveStatePathExpressionAsync(
  expression: BindingExpression,
  context: RuntimeBindingResolutionContext,
  diagnostics: DataSourceDiagnostic[],
): Promise<BindingValue | undefined> {
  if (isCapabilityReference(expression))
    return resolveRuntimeBindingExpression(expression, context, diagnostics);
  if (expression.kind === 'state')
    return resolveStateExpressionAsync(expression.path, context, diagnostics);
  if (expression.kind === 'literal') return expression.value;
  if (expression.kind === 'array') {
    const values = await Promise.all(
      expression.items.map((item) => resolveStatePathExpressionAsync(item, context, diagnostics)),
    );
    return values.every(isBindingValue) ? values : undefined;
  }
  if (
    expression.kind === 'arrayItem' ||
    expression.kind === 'filter' ||
    expression.kind === 'project'
  )
    return resolveRuntimeBindingExpression(expression, context, diagnostics);
  if (expression.kind === 'object')
    return resolveRuntimeBindingExpression(expression, context, diagnostics);
  if (expression.kind === 'string') {
    return composeBindingString(
      await Promise.all(
        expression.parts.map((part) => resolveStatePathExpressionAsync(part, context, diagnostics)),
      ),
    );
  }
  if (expression.kind === 'lookup') {
    const source = await resolveRuntimeBindingExpression(expression.source, context, diagnostics);
    return resolveStatePathExpressionAsync(
      selectLookupExpression(expression, source),
      context,
      diagnostics,
    );
  }
  if (expression.kind === 'transform') {
    return applyBindingValueTransforms(
      await resolveStatePathExpressionAsync(expression.value, context, diagnostics),
      expression.transforms,
    );
  }

  const value = await resolveStatePathExpressionAsync(expression.value, context, diagnostics);
  return value === undefined
    ? resolveStatePathExpressionAsync(expression.fallback, context, diagnostics)
    : value;
}

/*** Resolves a synchronous state path without allowing unresolved array segments to collapse it. */
export function resolveStatePathExpressionSync(
  expression: BindingExpression,
  context: RuntimeBindingResolutionContext,
  diagnostics: DataSourceDiagnostic[],
): BindingValue | undefined {
  if (isCapabilityReference(expression))
    return resolveRuntimeBindingExpressionSync(expression, context, diagnostics);
  if (expression.kind === 'state')
    return resolveStateExpressionSync(expression.path, context, diagnostics);
  if (expression.kind === 'literal') return expression.value;
  if (expression.kind === 'array') {
    const values = expression.items.map((item) =>
      resolveStatePathExpressionSync(item, context, diagnostics),
    );
    return values.every(isBindingValue) ? values : undefined;
  }
  if (
    expression.kind === 'arrayItem' ||
    expression.kind === 'filter' ||
    expression.kind === 'project'
  )
    return resolveRuntimeBindingExpressionSync(expression, context, diagnostics);
  if (expression.kind === 'object')
    return resolveRuntimeBindingExpressionSync(expression, context, diagnostics);
  if (expression.kind === 'string') {
    return composeBindingString(
      expression.parts.map((part) => resolveStatePathExpressionSync(part, context, diagnostics)),
    );
  }
  if (expression.kind === 'lookup') {
    const source = resolveRuntimeBindingExpressionSync(expression.source, context, diagnostics);
    return resolveStatePathExpressionSync(
      selectLookupExpression(expression, source),
      context,
      diagnostics,
    );
  }
  if (expression.kind === 'transform') {
    return applyBindingValueTransforms(
      resolveStatePathExpressionSync(expression.value, context, diagnostics),
      expression.transforms,
    );
  }

  const value = resolveStatePathExpressionSync(expression.value, context, diagnostics);
  return value === undefined
    ? resolveStatePathExpressionSync(expression.fallback, context, diagnostics)
    : value;
}

/*** Resolves state-mutation inputs while preserving every dynamic path segment. */
async function resolveStateMutationBindingInputMap(
  input: BindingInputMap | undefined,
  context: RuntimeBindingResolutionContext,
  diagnostics: DataSourceDiagnostic[],
): Promise<BindingValue | undefined> {
  return input === undefined ? undefined : resolveObjectAsync(input, context, diagnostics, true);
}

async function resolveArrayAsync(
  items: readonly BindingExpression[],
  context: RuntimeBindingResolutionContext,
  diagnostics: DataSourceDiagnostic[],
): Promise<BindingValue> {
  const values = await Promise.all(
    items.map((item) => resolveRuntimeBindingExpression(item, context, diagnostics)),
  );
  return values.filter((value): value is BindingValue => value !== undefined);
}

function resolveArraySync(
  items: readonly BindingExpression[],
  context: RuntimeBindingResolutionContext,
  diagnostics: DataSourceDiagnostic[],
): BindingValue {
  return items
    .map((item) => resolveRuntimeBindingExpressionSync(item, context, diagnostics))
    .filter((value): value is BindingValue => value !== undefined);
}

/*** Resolve an indexed array operation in authored operand order. */
async function resolveArrayItemAsync(
  expression: Extract<BindingExpression, { readonly kind: 'arrayItem' }>,
  context: RuntimeBindingResolutionContext,
  diagnostics: DataSourceDiagnostic[],
): Promise<BindingValue | undefined> {
  const source = await resolveRuntimeBindingExpression(expression.source, context, diagnostics);
  const index = await resolveRuntimeBindingExpression(expression.index, context, diagnostics);
  if (!Array.isArray(source) || !isValidArrayItemIndex(source, index)) return undefined;
  const fields =
    expression.operation === 'edit'
      ? await resolveObjectAsync(expression.fields ?? {}, context, diagnostics)
      : undefined;
  return applyArrayItemOperation(source, index, expression.operation, fields);
}

/*** Resolve the same operation from already materialized values during render. */
function resolveArrayItemSync(
  expression: Extract<BindingExpression, { readonly kind: 'arrayItem' }>,
  context: RuntimeBindingResolutionContext,
  diagnostics: DataSourceDiagnostic[],
): BindingValue | undefined {
  const source = resolveRuntimeBindingExpressionSync(expression.source, context, diagnostics);
  const index = resolveRuntimeBindingExpressionSync(expression.index, context, diagnostics);
  if (!Array.isArray(source) || !isValidArrayItemIndex(source, index)) return undefined;
  const fields =
    expression.operation === 'edit'
      ? resolveObjectSync(expression.fields ?? {}, context, diagnostics)
      : undefined;
  return applyArrayItemOperation(source, index, expression.operation, fields);
}

function isValidArrayItemIndex(
  source: readonly BindingValue[],
  index: BindingValue | undefined,
): index is number {
  return (
    typeof index === 'number' && Number.isSafeInteger(index) && index >= 0 && index < source.length
  );
}

function applyArrayItemOperation(
  source: readonly BindingValue[],
  index: number,
  operation: 'edit' | 'remove' | 'select',
  fields: BindingValue | undefined,
): BindingValue | undefined {
  if (operation === 'select') return source[index];
  if (operation === 'remove') return source.filter((_, position) => position !== index);
  const record = source[index];
  if (record === undefined || !isRecord(record) || !isRecord(fields)) return undefined;
  return source.map((item, position) => (position === index ? { ...record, ...fields } : item));
}

/*** Resolves an array source and each enabled equality rule before preserving matching records. */
async function resolveBindingArrayFilterAsync(
  expression: Extract<BindingExpression, { readonly kind: 'filter' }>,
  context: RuntimeBindingResolutionContext,
  diagnostics: DataSourceDiagnostic[],
): Promise<BindingValue | undefined> {
  const source = await resolveRuntimeBindingExpression(expression.source, context, diagnostics);
  if (!Array.isArray(source)) return undefined;
  const rules = await resolveBindingArrayFilterRulesAsync(expression.rules, context, diagnostics);
  const existence = await resolveBindingArrayExistenceRulesAsync(
    expression.existence ?? [],
    context,
    diagnostics,
  );
  return filterBindingArray(source, rules, existence);
}

/*** Resolves an already materialized array source and each enabled equality rule. */
function resolveBindingArrayFilterSync(
  expression: Extract<BindingExpression, { readonly kind: 'filter' }>,
  context: RuntimeBindingResolutionContext,
  diagnostics: DataSourceDiagnostic[],
): BindingValue | undefined {
  const source = resolveRuntimeBindingExpressionSync(expression.source, context, diagnostics);
  if (!Array.isArray(source)) return undefined;
  const rules = resolveBindingArrayFilterRulesSync(expression.rules, context, diagnostics);
  const existence = (expression.existence ?? []).filter((rule) =>
    matchesRuntimeBindingCondition(rule.when, context, diagnostics),
  );
  return filterBindingArray(source, rules, existence);
}

/*** Resolves every enabled filter value once in authored order. */
async function resolveBindingArrayFilterRulesAsync(
  rules: readonly BindingArrayFilterRule[],
  context: RuntimeBindingResolutionContext,
  diagnostics: DataSourceDiagnostic[],
): Promise<readonly ResolvedBindingArrayFilterRule[]> {
  const resolvedRules: ResolvedBindingArrayFilterRule[] = [];
  for (const rule of rules) {
    if (!(await matchesRuntimeBindingConditionAsync(rule.when, context, diagnostics))) continue;
    resolvedRules.push({
      path: rule.path,
      value: await resolveRuntimeBindingExpression(rule.value, context, diagnostics),
    });
  }
  return resolvedRules;
}

/*** Keeps the existence rules whose optional enablement condition holds, in authored order. */
async function resolveBindingArrayExistenceRulesAsync(
  rules: readonly BindingArrayExistenceRule[],
  context: RuntimeBindingResolutionContext,
  diagnostics: DataSourceDiagnostic[],
): Promise<readonly BindingArrayExistenceRule[]> {
  const enabled: BindingArrayExistenceRule[] = [];
  for (const rule of rules) {
    if (await matchesRuntimeBindingConditionAsync(rule.when, context, diagnostics)) {
      enabled.push(rule);
    }
  }
  return enabled;
}

/*** Resolves every enabled filter value once in authored order without side effects. */
function resolveBindingArrayFilterRulesSync(
  rules: readonly BindingArrayFilterRule[],
  context: RuntimeBindingResolutionContext,
  diagnostics: DataSourceDiagnostic[],
): readonly ResolvedBindingArrayFilterRule[] {
  return rules.flatMap((rule) =>
    matchesRuntimeBindingCondition(rule.when, context, diagnostics)
      ? [
          {
            path: rule.path,
            value: resolveRuntimeBindingExpressionSync(rule.value, context, diagnostics),
          },
        ]
      : [],
  );
}

/*** Retains records that satisfy every enabled equality and existence rule without changing their order. */
function filterBindingArray(
  source: readonly BindingValue[],
  rules: readonly ResolvedBindingArrayFilterRule[],
  existence: readonly BindingArrayExistenceRule[],
): BindingValue {
  return source.filter(
    (record) =>
      rules.every((rule) => {
        const value = readPath(record, rule.path);
        return value !== undefined && value === rule.value;
      }) &&
      existence.every((rule) => {
        const exists = readPath(record, rule.path) !== undefined;
        return rule.operator === 'exists' ? exists : !exists;
      }),
  );
}

/*** Maps each record of a resolved array to an object of the declared output fields; a field takes the first existing value of its primary path followed by its ordered fallback paths. */
function projectBindingArray(
  source: BindingValue | undefined,
  fields: Readonly<Record<string, string>>,
  fallbacks: Readonly<Record<string, readonly string[]>> = {},
): BindingValue | undefined {
  if (!Array.isArray(source)) return undefined;
  return source.filter(isRecord).map((record) =>
    Object.fromEntries(
      Object.entries(fields).flatMap(([name, path]) => {
        const value = [path, ...(Object.hasOwn(fallbacks, name) ? (fallbacks[name] ?? []) : [])]
          .map((candidate) => asBindingValue(readPath(record, candidate)))
          .find((candidate) => candidate !== undefined);
        return value === undefined ? [] : [[name, value] as const];
      }),
    ),
  );
}

/*** Compares already resolved portable condition operands with canonical condition semantics. */
function matchesResolvedBindingCondition(
  condition: BindingCondition,
  source: BindingValue | undefined,
  value: BindingValue | undefined,
): boolean {
  if (condition.operator === 'exists') return source !== undefined;
  if (condition.operator === 'notExists') return source === undefined;
  if (condition.operator === 'eq') return source === value;
  return source !== value;
}

interface ResolvedBindingArrayFilterRule {
  readonly path: string;
  readonly value: BindingValue | undefined;
}

/*** Resolve object fields, preserving strict path segments for state mutation inputs. */
async function resolveObjectAsync(
  fields: Readonly<Record<string, BindingExpression>>,
  context: RuntimeBindingResolutionContext,
  diagnostics: DataSourceDiagnostic[],
  preserveStatePath = false,
): Promise<BindingValue> {
  const entries = await Promise.all(
    Object.entries(fields).map(async ([key, expression]) => {
      const value = await (preserveStatePath && key === 'path'
        ? resolveStatePathExpressionAsync(expression, context, diagnostics)
        : resolveRuntimeBindingExpression(expression, context, diagnostics));
      return value === undefined ? undefined : ([key, value] as const);
    }),
  );
  return Object.fromEntries(
    entries.filter((entry): entry is readonly [string, BindingValue] => entry !== undefined),
  );
}

function resolveObjectSync(
  fields: Readonly<Record<string, BindingExpression>>,
  context: RuntimeBindingResolutionContext,
  diagnostics: DataSourceDiagnostic[],
  preserveStatePath = false,
): BindingValue {
  const entries = Object.entries(fields).map(([key, expression]) => {
    const value =
      preserveStatePath && key === 'path'
        ? resolveStatePathExpressionSync(expression, context, diagnostics)
        : resolveRuntimeBindingExpressionSync(expression, context, diagnostics);
    return value === undefined ? undefined : ([key, value] as const);
  });
  return Object.fromEntries(
    entries.filter((entry): entry is readonly [string, BindingValue] => entry !== undefined),
  );
}

function applyBindingValueTransforms(
  value: BindingValue | undefined,
  transforms: readonly BindingValueTransform[],
): BindingValue | undefined {
  return transforms.reduce(applyBindingValueTransform, value);
}

/***
 * Applies one binding value transform, resolving unsupported input to `undefined`.
 */
function applyBindingValueTransform(
  current: BindingValue | undefined,
  transform: BindingValueTransform,
): BindingValue | undefined {
  if (transform === 'length')
    return typeof current === 'string' || Array.isArray(current) ? current.length : undefined;
  if (transform === 'number') return transformToNumber(current);
  if (transform === 'string') return transformToString(current);
  if (typeof current !== 'string') return undefined;
  if (transform === 'trim') return current.trim();
  if (transform === 'uppercase') return current.toUpperCase();
  return current.toLowerCase();
}

/***
 * Converts finite numbers and numeric strings to numbers without coercing blank or malformed input.
 */
function transformToNumber(current: BindingValue | undefined): BindingValue | undefined {
  if (typeof current === 'number') return Number.isFinite(current) ? current : undefined;
  if (typeof current !== 'string' || current.trim().length === 0) return undefined;
  const numericValue = Number(current);
  return Number.isFinite(numericValue) ? numericValue : undefined;
}

/***
 * Preserves strings and converts finite numbers to strings; null, objects, arrays, booleans, and
 * non-finite numbers are rejected rather than implicitly coerced.
 */
function transformToString(current: BindingValue | undefined): BindingValue | undefined {
  if (typeof current === 'string') return current;
  return typeof current === 'number' && Number.isFinite(current) ? String(current) : undefined;
}

/***
 * Concatenates resolved string parts in order. The composition is missing when any part is missing
 * or null, and parts that are not strings or finite numbers are never implicitly coerced.
 */
function composeBindingString(
  parts: readonly (BindingValue | undefined)[],
): BindingValue | undefined {
  const texts = parts.map(transformToString);
  return texts.every((text) => typeof text === 'string') ? texts.join('') : undefined;
}

function createMissingCapabilityExecutorDiagnostic(capability: string): DataSourceDiagnostic {
  return {
    code: 'missing-adapter',
    message: `Capability '${capability}' requires an injected capability executor.`,
    severity: 'error',
  };
}

function readPath(value: unknown, path: string): unknown {
  if (path.length === 0) return value;
  return path.split('.').reduce<unknown>((current, part) => {
    if (Array.isArray(current))
      return /^(0|[1-9]\\d*)$/.test(part) ? current[Number(part)] : undefined;
    return isRecord(current) && Object.hasOwn(current, part) ? current[part] : undefined;
  }, value);
}

function asBindingValue(value: unknown): BindingValue | undefined {
  return isBindingValue(value) ? value : undefined;
}

function isBindingValue(value: unknown): value is BindingValue {
  if (value === null || ['boolean', 'number', 'string'].includes(typeof value)) return true;
  if (Array.isArray(value)) return value.every(isBindingValue);
  return isRecord(value) && Object.values(value).every(isBindingValue);
}
