import type { ApiDefinition, DataSchema, UiBindableValueMeta } from '@ankhorage/contracts';
import type { Capability } from '@ankhorage/contracts/capability';

/*** One selectable capability together with its projected input fields and response paths. */
export interface BindingCapabilityOption {
  readonly apiLabel: string;
  readonly capability: Capability;
  readonly inputFields: readonly BindingInputFieldOption[];
  readonly label: string;
  readonly responsePaths: readonly BindingResponsePathOption[];
}

/*** One input field of a capability, expressed in the bindable value vocabulary. */
export interface BindingInputFieldOption {
  readonly label: string;
  readonly name: string;
  readonly required: boolean;
  readonly value: UiBindableValueMeta;
}

/*** One selectable response path of a capability, expressed in the bindable value vocabulary. */
export interface BindingResponsePathOption {
  readonly label: string;
  readonly path: string;
  readonly value: UiBindableValueMeta;
}

/*** Host-owned metadata projected onto one input field without changing the capability option. */
export interface BindingInputFieldMetadataProjection<TMetadata> {
  readonly inputField: BindingInputFieldOption;
  readonly metadata: TMetadata;
}

/*** Context supplied to a host when it projects metadata for one selected input field. */
export interface BindingInputFieldMetadataProjectionContext {
  readonly api: ApiDefinition | undefined;
  readonly inputField: BindingInputFieldOption;
  readonly schema: DataSchema | undefined;
}
