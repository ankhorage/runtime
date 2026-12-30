import type { BindingSearchProvider, BindingValue } from '@ankhorage/contracts';
import type { Capability } from '@ankhorage/contracts/capability';

import {
  applyRuntimeBindingDataPath,
  resolveRuntimeBindingExpressionSync,
  type RuntimeCapabilityExecutionResult,
} from '../../runtimeBindings.js';
import type {
  SearchPageResponse,
  SearchPort,
  SearchProviderPlan,
  SearchRecord,
} from '../../types/federatedSearch.js';
import { createInvocationErrorDetail } from '../eventDispatch/createInvocationErrorDetail.js';
import { resolveEventOperationErrorCode } from '../eventDispatch/resolveEventOperationErrorCode.js';

/*** Requests exactly one page of one provider through the capability boundary. */
export async function executeSearchPageAsync(args: {
  readonly continuation: BindingValue | undefined;
  readonly plan: SearchProviderPlan;
  readonly port: SearchPort;
  readonly signal: AbortSignal;
}): Promise<SearchPageResponse> {
  const { continuation, plan, port, signal } = args;
  const { capability, pagination } = plan.provider;
  if (port.executeCapability === undefined) {
    port.diagnostics.push({
      code: 'missing-adapter',
      message: `Capability '${capability}' requires an injected capability executor.`,
      severity: 'error',
    });
    return { ok: false };
  }

  try {
    const result = await port.executeCapability({
      capability,
      event: port.event,
      input:
        pagination === undefined || continuation === undefined
          ? plan.input
          : { ...plan.input, [pagination.input]: continuation },
      node: port.node,
      signal,
    });
    if (signal.aborted) return { ok: false };
    port.diagnostics.push(...(result.diagnostics ?? []));
    return result.ok
      ? readPage(plan.provider, result.data, continuation, port)
      : createFailure(capability, result, port);
  } catch {
    if (!signal.aborted) pushAdapterError(capability, port);
    return { ok: false };
  }
}

/*** Retains only the public code and declared detail values of a failed provider. */
function createFailure(
  capability: Capability['id'],
  result: Extract<RuntimeCapabilityExecutionResult, { ok: false }>,
  port: SearchPort,
): SearchPageResponse {
  const code = resolveEventOperationErrorCode(port.apis, capability, result.diagnostics);
  return { error: createInvocationErrorDetail(code, result.failureDetail), ok: false };
}

/*** Projects the records of one successful page and derives its continuation. */
function readPage(
  provider: BindingSearchProvider,
  data: BindingValue,
  requested: BindingValue | undefined,
  port: SearchPort,
): SearchPageResponse {
  const { fallbacks, fields, items, pagination } = provider;
  const source = applyRuntimeBindingDataPath(data, items);
  if (!Array.isArray(source)) {
    pushAdapterError(provider.capability, port);
    return { ok: false };
  }

  const projected = resolveRuntimeBindingExpressionSync(
    { fallbacks, fields, kind: 'project', source: { kind: 'literal', value: source } },
    {},
  );
  const records = (Array.isArray(projected) ? projected : []) as readonly SearchRecord[];
  if (pagination === undefined) return { hasMore: false, ok: true, records };
  if (pagination.kind === 'cursor') {
    const next = applyRuntimeBindingDataPath(data, pagination.next);
    const hasMore = next !== undefined && next !== null && next !== '';
    return { continuation: next, hasMore, ok: true, records };
  }
  const current = typeof requested === 'number' ? requested : 0;
  return {
    continuation: pagination.kind === 'page' ? current + 1 : current + source.length,
    hasMore: source.length > 0,
    ok: true,
    records,
  };
}

/*** Reports a provider failure without disclosing provider detail. */
function pushAdapterError(capability: Capability['id'], port: SearchPort): void {
  port.diagnostics.push({
    code: 'adapter-error',
    message: `Capability '${capability}' could not be completed. Please try again.`,
    severity: 'error',
  });
}
