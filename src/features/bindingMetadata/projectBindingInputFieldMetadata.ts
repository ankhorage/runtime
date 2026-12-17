import type {
  ApiDefinition,
  ApiDefinitionRegistry,
  DataOperationConfig,
  DataSchema,
} from '@ankhorage/contracts';
import type { Capability } from '@ankhorage/contracts/capability';

import type {
  BindingCapabilityOption,
  BindingInputFieldMetadataProjection,
  BindingInputFieldMetadataProjectionContext,
} from '../../types/bindingMetadata.js';

/***
 * Project host-owned metadata from an already selected capability option.
 *
 * The option is neither changed nor annotated: hosts receive an overlay they can apply in their own
 * presentation model. Inline and API-local referenced schemas are resolved only to provide
 * projection context.
 */
export function projectBindingInputFieldMetadata<TMetadata>(args: {
  readonly apis: ApiDefinitionRegistry;
  readonly option: BindingCapabilityOption;
  readonly project: (context: BindingInputFieldMetadataProjectionContext) => TMetadata;
}): readonly BindingInputFieldMetadataProjection<TMetadata>[] {
  const apiOperation = findApiOperationForCapability(args.apis, args.option.capability);
  const api = apiOperation?.api;
  const schemas = collectInputFieldSchemas(args.option.capability, api, apiOperation?.operation);
  return args.option.inputFields.map((inputField) => ({
    inputField,
    metadata: args.project({
      inputField,
      schema: schemas.get(inputField.name),
      api,
    }),
  }));
}

/*** Find the API operation represented by a generated API capability. */
function findApiOperationForCapability(
  apis: ApiDefinitionRegistry,
  capability: Capability,
): undefined | { readonly api: ApiDefinition; readonly operation: DataOperationConfig } {
  return Object.values(apis)
    .flatMap((api) =>
      Object.values(api.endpoints).flatMap((endpoint) =>
        Object.values(endpoint.operations).map((operation) => ({ api, operation })),
      ),
    )
    .find(({ api, operation }) => capability.id === `api.${api.id}.${operation.id}`);
}

/*** Resolve the source schemas for input fields, preserving parameter precedence. */
function collectInputFieldSchemas(
  capability: Capability,
  api: ApiDefinition | undefined,
  operation: DataOperationConfig | undefined,
): ReadonlyMap<string, DataSchema | undefined> {
  const requestSchema = resolveSchema(operation?.request ?? capability.input, api);
  return new Map<string, DataSchema | undefined>([
    ...Object.entries(requestSchema?.properties ?? {}),
    ...(operation?.request?.parameters ?? []).map(
      (parameter) => [parameter.name, resolveSchema(parameter, api)] as const,
    ),
  ]);
}

/*** Resolve an inline or API-local referenced schema. */
function resolveSchema(
  slot: undefined | { readonly schema?: DataSchema; readonly schemaRef?: { readonly id: string } },
  api: ApiDefinition | undefined,
): DataSchema | undefined {
  return slot?.schema ?? (slot?.schemaRef ? api?.schemas?.[slot.schemaRef.id] : undefined);
}
