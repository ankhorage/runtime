import type {
  BindingExpression,
  BindingValue,
  ComponentDataBindingRegistry,
  ComponentEventDto,
  DataSourceDiagnostic,
  UiNode,
} from '@ankhorage/contracts';
import type { Capability } from '@ankhorage/contracts/capability';
import { isRecord } from '@ankhorage/utility/object';

import {
  executeRuntimeBindingInvocation,
  matchesRuntimeBindingCondition,
  resolveRuntimeBindingExpressionSync,
  type RuntimeBindingResolutionContext,
  type RuntimeBindingResultCache,
  type RuntimeBindingResultWriter,
  type RuntimeCapabilityExecutor,
} from './runtimeBindings.js';
import {
  resolveRuntimeEventOperationErrorMessage,
  type RuntimeEventOperationLifecycle,
} from './runtimeEventOperationLifecycle.js';
import type { RuntimeInvocationSchedulingContext } from './runtimeInvocationScheduling.js';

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
  readonly dataBindings?: ComponentDataBindingRegistry;
  readonly eventName?: string;
  readonly eventOperationLifecycle?: RuntimeEventOperationLifecycle;
  readonly executeCapability?: RuntimeCapabilityExecutor;
  readonly invocationSchedulingContext?: RuntimeInvocationSchedulingContext;
  readonly signal?: AbortSignal;
  readonly stateAdapter?: RuntimeBindingResolutionContext['stateAdapter'];
  readonly writeResultSlot?: RuntimeBindingResultWriter;
}

export interface RuntimeEventPropWrapArgs extends RuntimeActionResolutionScope {
  readonly disableActions: boolean;
  readonly node: UiNode;
  readonly props: Record<string, unknown>;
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
    | 'dataBindings'
    | 'eventOperationLifecycle'
    | 'executeCapability'
    | 'resultSlots'
    | 'stateAdapter'
    | 'writeResultSlot'
  > = {},
): RuntimeActionRegistry {
  return {
    async dispatchComponentEvent(args) {
      await dispatchRuntimeComponentEvent({ ...options, ...args });
    },
  };
}

/*** Executes every matching event invocation through the canonical capability path. */
export async function dispatchRuntimeComponentEvent(
  args: RuntimeComponentEventDispatchArgs,
): Promise<readonly DataSourceDiagnostic[]> {
  const eventName = args.eventName ?? inferLocalEventName(args.event.type);
  const bindings =
    args.dataBindings?.[args.node.id]?.events?.[eventName] ??
    args.dataBindings?.[args.node.id]?.events?.[args.event.type] ??
    [];
  const diagnostics: DataSourceDiagnostic[] = [];
  const resultSlots: Record<string, BindingValue | undefined> = { ...(args.resultSlots ?? {}) };

  if (args.invocationSchedulingContext !== undefined) {
    for (const [bindingIndex, binding] of bindings.entries()) {
      if (binding.target.schedule !== undefined) {
        args.invocationSchedulingContext.cancel(`${args.node.id}:${eventName}:${bindingIndex}`);
      }
    }
  }

  for (const [bindingIndex, binding] of bindings.entries()) {
    if (binding.target.schedule !== undefined && args.invocationSchedulingContext !== undefined) {
      diagnostics.push(
        ...(await args.invocationSchedulingContext.scheduleAsync({
          delayMs: binding.target.schedule.delayMs,
          identity: `${args.node.id}:${eventName}:${bindingIndex}`,
          runAsync: async (signal) =>
            dispatchRuntimeComponentEvent({
              ...args,
              resultSlots,
              dataBindings: {
                [args.node.id]: {
                  ...(args.dataBindings?.[args.node.id] ?? { componentId: args.node.id }),
                  events: {
                    [eventName]: bindings.slice(bindingIndex).map(({ target, when }) => ({
                      target: { ...target, schedule: undefined },
                      when,
                    })),
                  },
                },
              },
              invocationSchedulingContext: undefined,
              signal,
            }),
        })),
      );
      return diagnostics;
    }
    const context = {
      context: args.context,
      event: args.event,
      executeCapability: args.executeCapability,
      resultSlots,
      stateAdapter: args.stateAdapter,
      writeResultSlot: (slot: string, value: BindingValue | undefined) => {
        resultSlots[slot] = value;
        args.writeResultSlot?.(slot, value);
      },
    };
    if (!matchesRuntimeBindingCondition(binding.when, context)) continue;

    if (binding.target.result !== undefined) {
      context.writeResultSlot(binding.target.result, undefined);
    }

    const lifecycle = args.eventOperationLifecycle?.start({
      capability: binding.target.capability,
      nodeId: args.node.id,
    });
    if (args.eventOperationLifecycle !== undefined && lifecycle === undefined) break;

    const cancelLifecycle = () => {
      if (lifecycle !== undefined) args.eventOperationLifecycle?.cancel(lifecycle);
    };
    if (args.signal?.aborted) {
      cancelLifecycle();
      break;
    }
    args.signal?.addEventListener('abort', cancelLifecycle, { once: true });

    try {
      const result = await executeRuntimeBindingInvocation(
        binding.target,
        context,
        { event: args.event, node: args.node, signal: args.signal },
        diagnostics,
      );
      if (args.signal?.aborted) {
        cancelLifecycle();
        break;
      }
      if (lifecycle !== undefined && result?.ok) args.eventOperationLifecycle?.succeed(lifecycle);
      else if (lifecycle !== undefined)
        args.eventOperationLifecycle?.fail(
          lifecycle,
          resolveRuntimeEventOperationErrorMessage(diagnostics),
        );
    } catch {
      if (args.signal?.aborted) {
        cancelLifecycle();
        break;
      }
      diagnostics.push({
        code: 'adapter-error',
        message: `Capability '${binding.target.capability}' could not be completed. Please try again.`,
        severity: 'error',
      });
      if (lifecycle !== undefined)
        args.eventOperationLifecycle?.fail(
          lifecycle,
          resolveRuntimeEventOperationErrorMessage(diagnostics),
        );
      break;
    } finally {
      args.signal?.removeEventListener('abort', cancelLifecycle);
    }
  }

  return diagnostics;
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
}): ComponentEventDto<string, RuntimeEventPayload> {
  return {
    payload: createPayloadForEvent(args.eventName, args.handlerArgs, args.capability),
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

function inferLocalEventName(eventType: string): string {
  return eventType.split('.').at(-1) ?? eventType;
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
