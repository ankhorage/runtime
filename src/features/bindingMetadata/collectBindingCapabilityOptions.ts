import type {
  ApiDefinition,
  ApiDefinitionRegistry,
  DataOperationConfig,
  DataSchema,
  UiBindableValueMeta,
} from '@ankhorage/contracts';
import type { Capability } from '@ankhorage/contracts/capability';

import type {
  BindingCapabilityOption,
  BindingInputFieldOption,
  BindingResponsePathOption,
} from '../../types/bindingMetadata.js';

/*** Project injected host capabilities and declared API operations into deterministic binding choices. */
export function collectBindingCapabilityOptions(args: {
  readonly apis: ApiDefinitionRegistry;
  readonly capabilities: readonly Capability[];
}): readonly BindingCapabilityOption[] {
  return [
    ...args.capabilities.map(projectCapability),
    ...Object.values(args.apis).flatMap(projectApiOperations),
  ].sort((left, right) => left.label.localeCompare(right.label));
}

/*** Convert one injected executable capability into binding metadata. */
function projectCapability(capability: Capability): BindingCapabilityOption {
  return {
    capability,
    label: capability.id,
    apiLabel: capability.owner,
    inputFields: projectObjectFields(capability.input?.schema),
    responsePaths: [],
  };
}

/*** Project every declared API operation into an executable capability choice. */
function projectApiOperations(api: ApiDefinition): readonly BindingCapabilityOption[] {
  return Object.values(api.endpoints).flatMap((endpoint) =>
    Object.values(endpoint.operations).map((operation) => ({
      capability: {
        id: `api.${api.id}.${operation.id}`,
        owner: '@ankhorage/runtime',
        access: ['invoke'],
        binding: { kind: 'api', bindableAs: ['source', 'target'] },
        input: operation.request,
        output: operation.response,
      },
      label: `${api.name ?? api.id} · ${operation.name ?? operation.id}`,
      apiLabel: `${api.id} · ${api.origin} · ${api.protocol}`,
      inputFields: projectOperationFields(operation),
      responsePaths: projectResponsePaths(operation.response?.schema),
    })),
  );
}

/*** Project parameters and request-body fields while preserving parameter precedence. */
function projectOperationFields(
  operation: DataOperationConfig,
): readonly BindingInputFieldOption[] {
  return [
    ...(operation.request?.parameters ?? []).map((parameter) => ({
      name: parameter.name,
      label: parameter.description ?? parameter.name,
      value: projectSchema(parameter.schema),
      required: parameter.required ?? false,
    })),
    ...projectObjectFields(operation.request?.schema),
  ].filter(
    (field, index, fields) =>
      fields.findIndex((candidate) => candidate.name === field.name) === index,
  );
}

/*** Project one object schema's immediate fields for capability input authoring. */
function projectObjectFields(schema: DataSchema | undefined): readonly BindingInputFieldOption[] {
  return Object.entries(schema?.properties ?? {}).map(([name, value]) => ({
    name,
    label: value.title ?? name,
    value: projectSchema(value),
    required: schema?.required?.includes(name) ?? false,
  }));
}

/*** Project the response root and its immediate fields into deterministic selectable paths. */
function projectResponsePaths(
  schema: DataSchema | undefined,
): readonly BindingResponsePathOption[] {
  return [
    { path: '', label: 'Response', value: projectSchema(schema) },
    ...Object.entries(schema?.properties ?? {}).map(([name, value]) => ({
      path: name,
      label: name,
      value: projectSchema(value),
    })),
  ];
}

/*** Translate schema primitives into the bindable value vocabulary. */
function projectSchema(schema: DataSchema | undefined): UiBindableValueMeta {
  if (!schema) return { type: 'unknown' };
  if (schema.type === 'integer') return { type: 'number' };
  if (schema.type === 'array') return { type: 'array', itemType: projectSchema(schema.items).type };
  if (schema.type === 'object') return { type: 'object' };
  return {
    type:
      schema.type === 'boolean' || schema.type === 'number' || schema.type === 'string'
        ? schema.type
        : 'unknown',
  };
}
