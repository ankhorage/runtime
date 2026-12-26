import type { ApiDefinitionRegistry, DataOperationConfig } from '@ankhorage/contracts';

/*** Resolves an `api.<apiId>.<operationId>` capability to its declared API operation. */
export function resolveApiCapabilityTarget(
  capability: string,
  apis: ApiDefinitionRegistry,
):
  | undefined
  | {
      readonly api: ApiDefinitionRegistry[string];
      readonly endpointId: string;
      readonly operation: DataOperationConfig;
      readonly operationId: string;
    } {
  if (!capability.startsWith('api.')) return undefined;
  const target = capability.slice(4);
  const delimiter = target.indexOf('.');
  if (delimiter < 1 || delimiter === target.length - 1) return undefined;
  const apiId = target.slice(0, delimiter);
  const operationId = target.slice(delimiter + 1);
  const api = Object.entries(apis).find(([id]) => id === apiId)?.[1];
  if (api === undefined) return undefined;
  const endpoint = Object.values(api.endpoints).find((candidate) =>
    Object.hasOwn(candidate.operations, operationId),
  );
  if (endpoint === undefined) return undefined;
  const operation = Object.entries(endpoint.operations).find(([id]) => id === operationId)?.[1];
  if (operation === undefined) return undefined;
  return { api, endpointId: endpoint.id, operation, operationId };
}
