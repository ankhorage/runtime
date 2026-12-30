import type {
  ApiDefinitionRegistry,
  BindingExpression,
  BindingValue,
  ComponentDataBindingRegistry,
  ComponentEventDto,
  DataSourceDiagnostic,
  UiComponentMeta,
  UiNode,
} from '@ankhorage/contracts';
import type { Capability } from '@ankhorage/contracts/capability';
import { isRecord } from '@ankhorage/utility/object';

import { isPayloadlessComponentEvent } from './features/componentEvents/isPayloadlessComponentEvent.js';
import { omitUndefinedPayloadProperties } from './features/componentEvents/omitUndefinedPayloadProperties.js';
import { dispatchRuntimeEventBindingsAsync } from './features/eventDispatch/dispatchRuntimeEventBindingsAsync.js';
import { createSearchSessions } from './features/federatedSearch/createSearchSessions.js';
import { createWriteSequences } from './features/writeSequences/createWriteSequences.js';
import {
  resolveRuntimeBindingExpressionSync,
  type RuntimeBindingResolutionContext,
  type RuntimeBindingResultCache,
  type RuntimeBindingResultWriter,
  type RuntimeCapabilityExecutor,
} from './runtimeBindings.js';
import type { RuntimeEventOperationLifecycle } from './runtimeEventOperationLifecycle.js';
import type { RuntimeInvocationSchedulingContext } from './runtimeInvocationScheduling.js';
import type { SearchSessions } from './types/federatedSearch.js';
import type { WriteSequences } from './types/writeSequences.js';

type RuntimeEventPayload = Record<string, unknown>;
type RuntimeEventHandler = (...args: unknown[]) => unknown;

export type RuntimeEventCapabilityResolver = (args: {
  readonly eventName: string;
  readonly node: UiNode;
}) => Capability['id'] | undefined;

export interface RuntimeActionRegistry {
  dispatchComponentEvent(args: RuntimeComponentEventDispatchArgs): Promise<void>;
}

export interface RuntimeActionResolutionScope {
  readonly context?: Record<string, unknown>;
  readonly resultSlots?: RuntimeBindingResultCache;
  readonly state?: Record<string, unknown>;
}

export interface RuntimeActionResolutionArgs extends RuntimeActionResolutionScope {
  readonly event: ComponentEventDto<string, object>;
}

export interface RuntimeComponentEventDispatchArgs extends RuntimeActionResolutionScope {
  readonly event: ComponentEventDto<string, object>;
  readonly node: UiNode;
  /** Declared API operations; only their `validationError` and `conflictError` codes become bindable. */
  readonly apis?: ApiDefinitionRegistry;
  readonly dataBindings?: ComponentDataBindingRegistry;
  readonly eventName?: string;
  readonly eventOperationLifecycle?: RuntimeEventOperationLifecycle;
  readonly executeCapability?: RuntimeCapabilityExecutor;
  readonly invocationSchedulingContext?: RuntimeInvocationSchedulingContext;
  /*** Federated searches of the owning renderer; search bindings fail without them. */
  readonly searchSessions?: SearchSessions;
  readonly signal?: AbortSignal;
  readonly stateAdapter?: RuntimeBindingResolutionContext['stateAdapter'];
  readonly writeResultSlot?: RuntimeBindingResultWriter;
  /*** Write sequences of the owning application instance; sequence bindings fail without them. */
  readonly writeSequences?: WriteSequences;
}

export interface RuntimeEventPropWrapArgs extends RuntimeActionResolutionScope {
  readonly disableActions: boolean;
  readonly node: UiNode;
  readonly props: Record<string, unknown>;
  /*** Published metadata of the node's component; explicitly payloadless events dispatch `{}`. */
  readonly componentMeta?: UiComponentMeta;
  readonly dataBindings?: ComponentDataBindingRegistry;
  readonly resolveEventCapability?: RuntimeEventCapabilityResolver;
  readonly dispatchComponentEvent: (
    args: RuntimeComponentEventDispatchArgs,
  ) => Promise<void> | void;
}

/*** Creates a registry that dispatches every authored event through one capability executor. */
export function createRuntimeActionRegistry(
  options: Pick<
    RuntimeComponentEventDispatchArgs,
    | 'apis'
    | 'dataBindings'
    | 'eventOperationLifecycle'
    | 'executeCapability'
    | 'resultSlots'
    | 'stateAdapter'
    | 'writeResultSlot'
  > = {},
): RuntimeActionRegistry {
  const writeSequences = createWriteSequences();
  const searchSessions = createSearchSessions();
  return {
    async dispatchComponentEvent(args) {
      await dispatchRuntimeComponentEvent({ searchSessions, writeSequences, ...options, ...args });
    },
  };
}

/*** Executes every matching event invocation through the canonical capability path. */
export async function dispatchRuntimeComponentEvent(
  args: RuntimeComponentEventDispatchArgs,
): Promise<readonly DataSourceDiagnostic[]> {
  return (await dispatchRuntimeEventBindingsAsync(args)).diagnostics;
}

/*** Wraps component callbacks so manifest event bindings retain the original callback behavior. */
export function wrapRuntimeEventProps(args: RuntimeEventPropWrapArgs): Record<string, unknown> {
  const props = { ...args.props };
  if (args.disableActions || args.dataBindings?.[args.node.id]?.events === undefined) return props;

  for (const eventName of Object.keys(args.dataBindings[args.node.id]?.events ?? {})) {
    const propName = eventNameToCallbackProp(eventName);
    const existing = props[propName];
    props[propName] = (...handlerArgs: unknown[]) => {
      const result = isRuntimeEventHandler(existing) ? existing(...handlerArgs) : undefined;
      void args.dispatchComponentEvent({
        context: args.context,
        dataBindings: args.dataBindings,
        event: createComponentEventFromHandlerArgs({
          capability: args.resolveEventCapability?.({ eventName, node: args.node }),
          componentMeta: args.componentMeta,
          eventName,
          handlerArgs,
          node: args.node,
        }),
        eventName,
        node: args.node,
        resultSlots: args.resultSlots,
        state: args.state,
      });
      return result;
    };
  }
  return props;
}

/*** Maps a platform callback invocation to the portable component event representation. */
export function createComponentEventFromHandlerArgs(args: {
  readonly eventName: string;
  readonly handlerArgs: readonly unknown[];
  readonly node: UiNode;
  readonly capability?: Capability['id'];
  readonly componentMeta?: UiComponentMeta;
}): ComponentEventDto<string, RuntimeEventPayload> {
  return {
    payload: isPayloadlessComponentEvent(args.componentMeta, args.eventName)
      ? {}
      : omitUndefinedPayloadProperties(
          createPayloadForEvent(args.eventName, args.handlerArgs, args.capability),
        ),
    sourceNodeId: args.node.id,
    type: args.capability ?? args.eventName,
  };
}

/*** Resolves an authored expression-shaped payload for imperative consumers. */
export function resolveRuntimeActionValue(
  value: BindingExpression,
  args: RuntimeActionResolutionArgs,
): BindingValue | undefined {
  return resolveRuntimeBindingExpressionSync(value, args);
}

/*** Normalizes callback values into the portable object-shaped event payload contract. */
function createPayloadForEvent(
  eventName: string,
  args: readonly unknown[],
  capability: Capability['id'] | undefined,
): RuntimeEventPayload {
  if (eventName === 'submit') return createSubmitPayload(capability, args[0]);
  if (eventName === 'changeText' || eventName === 'valueChange' || eventName === 'searchChange')
    return { value: args[0] };
  if (eventName === 'checkedChange') return { checked: args[0] };
  if (eventName === 'openChange') return { open: args[0] };
  if (eventName === 'itemPress') {
    const item = asRecord(args[0]) ?? {};
    return typeof item.id === 'string' || typeof item.id === 'number'
      ? { item, itemId: item.id }
      : { item };
  }
  const [value] = args;
  return asRecord(value) ?? (isSerializableScalar(value) ? { value } : {});
}

/*** Preserves published submit payload contracts at the Runtime event boundary. */
function createSubmitPayload(
  capability: Capability['id'] | undefined,
  value: unknown,
): RuntimeEventPayload {
  if (value === undefined) return {};
  if (capability === 'signUpForm.submit') return { values: asRecord(value) ?? {} };
  return asRecord(value) ?? { value };
}

function eventNameToCallbackProp(eventName: string): string {
  return `on${eventName.charAt(0).toUpperCase()}${eventName.slice(1)}`;
}

function isRuntimeEventHandler(value: unknown): value is RuntimeEventHandler {
  return typeof value === 'function';
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return isRecord(value) ? value : undefined;
}

/*** Accepts scalar values that retain their exact meaning through Runtime bindings. */
function isSerializableScalar(value: unknown): value is boolean | null | number | string {
  return (
    value === null ||
    typeof value === 'boolean' ||
    typeof value === 'string' ||
    (typeof value === 'number' && Number.isFinite(value))
  );
}
