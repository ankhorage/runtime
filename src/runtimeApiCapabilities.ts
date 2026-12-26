import type {
  ApiDefinitionRegistry,
  BindingValue,
  DataOperationConfig,
  DataSourceDiagnostic,
} from '@ankhorage/contracts';
import type { EndpointTestCredentialResolver, EndpointTestFetch } from '@ankhorage/data-sources';
import { testEndpoint } from '@ankhorage/data-sources';
import { isRecord } from '@ankhorage/utility/object';

import { resolveApiCapabilityTarget } from './features/apiCapabilities/resolveApiCapabilityTarget.js';
import type {
  RuntimeCapabilityExecutionArgs,
  RuntimeCapabilityExecutionResult,
  RuntimeCapabilityExecutor,
} from './runtimeBindings.js';

export interface RuntimeApiCapabilityExecutorOptions {
  readonly apis: ApiDefinitionRegistry;
  /*** Resolves credential references only within a trusted host execution boundary. */
  readonly credentialResolver?: EndpointTestCredentialResolver;
  readonly fetch?: EndpointTestFetch;
  /*** Delegates one declared operation to a trusted host without disclosing its upstream target or credentials. */
  readonly operationTransport?: RuntimeApiOperationTransport;
}

/*** The only client-to-host data required to execute a declared external API operation. */
export interface RuntimeApiOperationTransportInput {
  readonly apiId: string;
  readonly endpointId: string;
  readonly input: Readonly<Record<string, BindingValue>>;
  /** The invoked manifest operation, for safe declared failure-detail projection. */
  readonly operation: DataOperationConfig;
  readonly operationId: string;
}

/***
 * A host-owned external-operation boundary that accepts identity, declaration and validated input.
 *
 * On a parsed non-success response, the transport may pass its exact status, body and `operation`
 * to `projectRuntimeOperationFailureDetail`, then attach that value only to an `ok: false` result.
 */
export type RuntimeApiOperationTransport = (
  input: RuntimeApiOperationTransportInput,
) => Promise<RuntimeCapabilityExecutionResult>;

/*** Creates the canonical API capability adapter over Runtime's existing data-operation executor. */
export function createRuntimeApiCapabilityExecutor(
  options: RuntimeApiCapabilityExecutorOptions,
): RuntimeCapabilityExecutor {
  return async (args) => executeRuntimeApiCapabilityAsync(args, options);
}

async function executeRuntimeApiCapabilityAsync(
  args: RuntimeCapabilityExecutionArgs,
  options: RuntimeApiCapabilityExecutorOptions,
): Promise<RuntimeCapabilityExecutionResult> {
  const target = resolveApiCapabilityTarget(args.capability, options.apis);
  if (target === undefined) return missingApiCapability(args.capability);
  const values = asBindingValueRecord(args.input);
  if (args.input !== undefined && values === undefined)
    return invalidApiCapabilityInput(args.capability);

  if (options.operationTransport !== undefined) {
    try {
      return await options.operationTransport({
        apiId: target.api.id,
        endpointId: target.endpointId,
        input: values ?? {},
        operation: target.operation,
        operationId: target.operationId,
      });
    } catch {
      return remoteApiFailure();
    }
  }

  try {
    const result = await testEndpoint({
      api: target.api,
      credentialResolver: options.credentialResolver,
      endpointId: target.endpointId,
      fetch: options.fetch,
      operationId: target.operationId,
      values,
    });
    return result.ok
      ? { data: result.data ?? null, diagnostics: result.diagnostics, ok: true }
      : { diagnostics: redactRuntimeApiDiagnostics(result.diagnostics), ok: false };
  } catch {
    return remoteApiFailure();
  }
}

/*** Removes remote transport detail before API diagnostics can reach Runtime bindings or props. */
function redactRuntimeApiDiagnostics(
  diagnostics: readonly DataSourceDiagnostic[],
): readonly DataSourceDiagnostic[] {
  return diagnostics.map((diagnostic) =>
    diagnostic.code === 'network-error'
      ? { ...diagnostic, message: 'The API operation could not be completed. Please try again.' }
      : diagnostic,
  );
}

/*** Converts resolver failures into a credential-safe Runtime diagnostic. */
function remoteApiFailure(): RuntimeCapabilityExecutionResult {
  return {
    diagnostics: [
      {
        code: 'adapter-error',
        message: 'The API operation could not be completed. Please try again.',
        severity: 'error',
      },
    ],
    ok: false,
  };
}

function asBindingValueRecord(
  value: BindingValue | undefined,
): Readonly<Record<string, BindingValue>> | undefined {
  return isBindingValueRecord(value) ? value : undefined;
}

function isBindingValueRecord(
  value: BindingValue | undefined,
): value is Readonly<Record<string, BindingValue>> {
  return isRecord(value);
}

function missingApiCapability(capability: string): RuntimeCapabilityExecutionResult {
  return {
    diagnostics: [
      {
        code: 'missing-operation',
        message: `API capability '${capability}' does not resolve to a configured API operation.`,
        severity: 'error',
      },
    ],
    ok: false,
  };
}

function invalidApiCapabilityInput(capability: string): RuntimeCapabilityExecutionResult {
  const diagnostic: DataSourceDiagnostic = {
    code: 'invalid-config',
    message: `API capability '${capability}' input must resolve to an object.`,
    severity: 'error',
  };
  return { diagnostics: [diagnostic], ok: false };
}
