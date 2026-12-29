import type {
  BindingValue,
  DataSourceDiagnostic,
  UiNode,
  UiNodeRepeatSpec,
} from '@ankhorage/contracts';
import { isRecord } from '@ankhorage/utility/object';

import {
  resolveRuntimeBindingExpression,
  resolveRuntimeBindingExpressionSync,
  type RuntimeBindingResolutionContext,
  type RuntimeBindingResultWriter,
} from './runtimeBindings.js';

export interface RuntimeRepeatResolutionContext extends RuntimeBindingResolutionContext {
  readonly node: UiNode;
  readonly writeResultSlot?: RuntimeBindingResultWriter;
}

export interface RuntimeRepeatItemsResult {
  readonly diagnostics: readonly DataSourceDiagnostic[];
  readonly items: readonly BindingValue[];
}

export interface RuntimeRepeatItemsSyncResult extends RuntimeRepeatItemsResult {
  readonly status: 'pending' | 'ready';
}

/*** Resolves an already materialized repeat expression for the current render pass. */
export function resolveRuntimeRepeatItemsSync(
  repeat: UiNodeRepeatSpec,
  context: RuntimeRepeatResolutionContext,
): RuntimeRepeatItemsSyncResult {
  const diagnostics: DataSourceDiagnostic[] = [];
  const value = resolveRuntimeBindingExpressionSync(repeat.source, context, diagnostics);
  if (value !== undefined || context.executeCapability === undefined) {
    return { status: 'ready', ...finalizeRuntimeRepeatItems(repeat, value, diagnostics) };
  }
  return { status: 'pending', diagnostics, items: [] };
}

/*** Resolves a repeat expression asynchronously through the canonical capability executor. */
export async function resolveRuntimeRepeatItemsAsync(
  repeat: UiNodeRepeatSpec,
  context: RuntimeRepeatResolutionContext,
): Promise<RuntimeRepeatItemsResult> {
  const diagnostics: DataSourceDiagnostic[] = [];
  const value = await resolveRuntimeBindingExpression(repeat.source, context, diagnostics);
  return finalizeRuntimeRepeatItems(repeat, value, diagnostics);
}

/*** Adds one repeat item under its configured alias without discarding outer context values. */
export function createRuntimeRepeatBindingContext(args: {
  readonly item: BindingValue;
  readonly baseContext?: Record<string, unknown>;
  readonly index?: number;
  readonly itemAlias?: string;
}): Record<string, unknown> {
  const runtime = isRecord(args.baseContext?.runtime) ? args.baseContext.runtime : {};
  const repeat = isRecord(runtime.repeat) ? runtime.repeat : {};
  return {
    ...(args.baseContext ?? {}),
    runtime: {
      ...runtime,
      repeat: {
        ...repeat,
        item: args.item,
        ...(args.index === undefined ? {} : { index: args.index }),
      },
    },
    [args.itemAlias ?? 'item']: args.item,
  };
}

/*** Selects a stable primitive key from the repeat item, falling back to its index. */
export function resolveRuntimeRepeatItemKey(args: {
  readonly index: number;
  readonly item: BindingValue;
  readonly itemAlias?: string;
  readonly keyPath?: string;
}): number | string {
  return (
    readRepeatPrimitive(args.item, args.keyPath ?? 'id') ??
    readRepeatPrimitive(args.item, 'id') ??
    readRepeatPrimitive(args.item, 'itemId') ??
    args.index
  );
}

function finalizeRuntimeRepeatItems(
  repeat: UiNodeRepeatSpec,
  value: BindingValue | undefined,
  diagnostics: readonly DataSourceDiagnostic[],
): RuntimeRepeatItemsResult {
  if (Array.isArray(value)) return { diagnostics, items: value };
  return {
    diagnostics: [
      ...diagnostics,
      {
        code: 'invalid-config',
        message: 'Repeat source must resolve to an array.',
        severity: 'error',
      },
    ],
    items: [],
  };
}

function readRepeatPrimitive(value: BindingValue, path: string): number | string | undefined {
  const resolved = path.split('.').reduce<unknown>((current, part) => {
    if (typeof current !== 'object' || current === null || Array.isArray(current)) return undefined;
    return (current as Record<string, unknown>)[part];
  }, value);
  return typeof resolved === 'string' || typeof resolved === 'number' ? resolved : undefined;
}
