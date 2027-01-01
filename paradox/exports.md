# Public API

## applyRuntimeBindingDataPath

Kind: `function`
Module: `src/runtimeBindings.ts`
Source: `src/runtimeBindings.ts:632:1`

Applies a dotted path to a serializable binding value.

### Signatures

- `(value: import("@ankhorage/contracts").SerializableValue | undefined, path: string | undefined) => import("@ankhorage/contracts").SerializableValue | undefined`
  - path: `string | undefined`
  - value: `import("@ankhorage/contracts").SerializableValue | undefined`
  - returns: `import("@ankhorage/contracts").SerializableValue | undefined`

## BindingCapabilityOption

Kind: `type`
Module: `src/types/bindingMetadata.ts`
Source: `src/types/bindingMetadata.ts:5:1`

One selectable capability together with its projected input fields and response paths.

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| apiLabel | property | `string` | yes |  |
| capability | property | `Capability` | yes |  |
| inputFields | property | `readonly BindingInputFieldOption[]` | yes |  |
| label | property | `string` | yes |  |
| responsePaths | property | `readonly BindingResponsePathOption[]` | yes |  |

## BindingInputFieldMetadataProjection

Kind: `type`
Module: `src/types/bindingMetadata.ts`
Source: `src/types/bindingMetadata.ts:29:1`

Host-owned metadata projected onto one input field without changing the capability option.

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| inputField | property | `BindingInputFieldOption` | yes |  |
| metadata | property | `TMetadata` | yes |  |

## BindingInputFieldMetadataProjectionContext

Kind: `type`
Module: `src/types/bindingMetadata.ts`
Source: `src/types/bindingMetadata.ts:35:1`

Context supplied to a host when it projects metadata for one selected input field.

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| api | property | `ApiDefinition \| undefined` | yes |  |
| inputField | property | `BindingInputFieldOption` | yes |  |
| schema | property | `DataSchema \| undefined` | yes |  |

## BindingInputFieldOption

Kind: `type`
Module: `src/types/bindingMetadata.ts`
Source: `src/types/bindingMetadata.ts:14:1`

One input field of a capability, expressed in the bindable value vocabulary.

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| label | property | `string` | yes |  |
| name | property | `string` | yes |  |
| required | property | `boolean` | yes |  |
| value | property | `UiBindableValueMeta` | yes |  |

## BindingResponsePathOption

Kind: `type`
Module: `src/types/bindingMetadata.ts`
Source: `src/types/bindingMetadata.ts:22:1`

One selectable response path of a capability, expressed in the bindable value vocabulary.

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| label | property | `string` | yes |  |
| path | property | `string` | yes |  |
| value | property | `UiBindableValueMeta` | yes |  |

## ClipboardWriter

Kind: `type`
Module: `src/types/clipboard.ts`
Source: `src/types/clipboard.ts:5:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| writeTextAsync | property | `(text: string) => Promise<ClipboardWriteResult>` | yes |  |

## ClipboardWriteResult

Kind: `unknown`
Module: `src/types/clipboard.ts`
Source: `src/types/clipboard.ts:2:1`

## ClipboardWriterProvider

Kind: `function`
Module: `src/ClipboardWriterProvider.tsx`
Source: `src/ClipboardWriterProvider.tsx:7:1`

Supplies the host-owned clipboard writer without selecting a browser or native implementation.

### Signatures

- `(props: { readonly children: React.ReactNode; readonly writer: ClipboardWriter; }) => React.JSX.Element`
  - props: `{ readonly children: React.ReactNode; readonly writer: ClipboardWriter; }`
  - returns: `React.JSX.Element`

## collectBindingCapabilityOptions

Kind: `function`
Module: `src/features/bindingMetadata/collectBindingCapabilityOptions.ts`
Source: `src/features/bindingMetadata/collectBindingCapabilityOptions.ts:17:1`

Project injected host capabilities and declared API operations into deterministic binding choices.

### Signatures

- `(args: { readonly apis: ApiDefinitionRegistry; readonly capabilities: readonly Capability[]; }) => readonly BindingCapabilityOption[]`
  - args: `{ readonly apis: ApiDefinitionRegistry; readonly capabilities: readonly Capability[]; }`
  - returns: `readonly BindingCapabilityOption[]`

## ComponentRegistry

Kind: `unknown`
Module: `src/componentRegistry.ts`
Source: `src/componentRegistry.ts:3:1`

## composeRuntimeCapabilityExecutor

Kind: `function`
Module: `src/runtimeCapabilityExecutor.ts`
Source: `src/runtimeCapabilityExecutor.ts:20:1`

Keeps local state mutations while preferring the configured host executor for API capabilities.

### Signatures

- `(composition: RuntimeCapabilityExecutorComposition) => RuntimeCapabilityExecutor`
  - composition: `RuntimeCapabilityExecutorComposition`
  - returns: `RuntimeCapabilityExecutor`

## composeRuntimeNodePropsResolver

Kind: `function`
Module: `src/RuntimeRendererConfig.tsx`
Source: `src/RuntimeRendererConfig.tsx:114:1`

### Signatures

- `(localResolver?: RuntimeNodePropsResolver | undefined, inheritedResolver?: RuntimeNodePropsResolver | undefined) => RuntimeNodePropsResolver | undefined`
  - inheritedResolver: `RuntimeNodePropsResolver | undefined` (optional)
  - localResolver: `RuntimeNodePropsResolver | undefined` (optional)
  - returns: `RuntimeNodePropsResolver | undefined`

## composeRuntimeRendererWrapNode

Kind: `function`
Module: `src/RuntimeRendererConfig.tsx`
Source: `src/RuntimeRendererConfig.tsx:99:1`

### Signatures

- `(innerWrapNode?: ((args: RuntimeRendererWrapArgs) => React.ReactNode) | undefined, outerWrapNode?: ((args: RuntimeRendererWrapArgs) => React.ReactNode) | undefined) => ((args: RuntimeRendererWrapArgs) => React.ReactNode) | undefined`
  - innerWrapNode: `((args: RuntimeRendererWrapArgs) => React.ReactNode) | undefined` (optional)
  - outerWrapNode: `((args: RuntimeRendererWrapArgs) => React.ReactNode) | undefined` (optional)
  - returns: `((args: RuntimeRendererWrapArgs) => React.ReactNode) | undefined`

## createComponentEventFromHandlerArgs

Kind: `function`
Module: `src/runtimeActionRegistry.ts`
Source: `src/runtimeActionRegistry.ts:146:1`

Maps a platform callback invocation to the portable component event representation.

### Signatures

- `(args: { readonly eventName: string; readonly handlerArgs: readonly unknown[]; readonly node: UiNode; readonly capability?: Capability["id"]; readonly componentMeta?: UiComponentMeta; }) => ComponentEventDto<string, RuntimeEventPayload>`
  - args: `{ readonly eventName: string; readonly handlerArgs: readonly unknown[]; readonly node: UiNode; readonly capability?: Capability["id"]; readonly componentMeta?: UiComponentMeta; }`
  - returns: `ComponentEventDto<string, RuntimeEventPayload>`

## createComponentRegistry

Kind: `function`
Module: `src/componentRegistry.ts`
Source: `src/componentRegistry.ts:5:1`

### Signatures

- `(registries?: readonly Readonly<Record<string, React.ElementType<any, keyof React.JSX.IntrinsicElements>>>[]) => Readonly<Record<string, React.ElementType<any, keyof React.JSX.IntrinsicElements>>>`
  - registries: `readonly Readonly<Record<string, React.ElementType<any, keyof React.JSX.IntrinsicElements>>>[]` (optional)
  - returns: `Readonly<Record<string, React.ElementType<any, keyof React.JSX.IntrinsicElements>>>`

## createPendingRuntimeScreenOperationLoaderState

Kind: `function`
Module: `src/runtimeScreenLoaders.ts`
Source: `src/runtimeScreenLoaders.ts:104:1`

Constructs a pending state for capability-backed screen loaders.

### Signatures

- `(args: { readonly dependencyKey: string; readonly loaders?: readonly ScreenDataLoaderDefinition[]; readonly previousState?: RuntimeScreenOperationLoaderState; }) => RuntimeScreenOperationLoaderState`
  - args: `{ readonly dependencyKey: string; readonly loaders?: readonly ScreenDataLoaderDefinition[]; readonly previousState?: RuntimeScreenOperationLoaderState; }`
  - returns: `RuntimeScreenOperationLoaderState`

## createRuntimeActionRegistry

Kind: `function`
Module: `src/runtimeActionRegistry.ts`
Source: `src/runtimeActionRegistry.ts:86:1`

Creates a registry that dispatches every authored event through one capability executor.

### Signatures

- `(options?: Pick<RuntimeComponentEventDispatchArgs, "stateAdapter" | "apis" | "dataBindings" | "eventOperationLifecycle" | "executeCapability" | "resultSlots" | "writeResultSlot">) => RuntimeActionRegistry`
  - options: `Pick<RuntimeComponentEventDispatchArgs, "stateAdapter" | "apis" | "dataBindings" | "eventOperationLifecycle" | "executeCapability" | "resultSlots" | "writeResultSlot">` (optional)
  - returns: `RuntimeActionRegistry`

## createRuntimeApiCapabilityExecutor

Kind: `function`
Module: `src/runtimeApiCapabilities.ts`
Source: `src/runtimeApiCapabilities.ts:48:1`

Creates the canonical API capability adapter over Runtime's existing data-operation executor.

### Signatures

- `(options: RuntimeApiCapabilityExecutorOptions) => RuntimeCapabilityExecutor`
  - options: `RuntimeApiCapabilityExecutorOptions`
  - returns: `RuntimeCapabilityExecutor`

## createRuntimeAuthoringOverlayConfig

Kind: `function`
Module: `src/runtimeAuthoringOverlay.ts`
Source: `src/runtimeAuthoringOverlay.ts:46:1`

Creates the renderer configuration that connects a host authoring overlay without importing its UI toolkit.

### Signatures

- `(adapter: RuntimeAuthoringOverlayAdapter) => Pick<RuntimeRendererConfig, "disableActions" | "wrapNode">`
  - adapter: `RuntimeAuthoringOverlayAdapter`
  - returns: `Pick<RuntimeRendererConfig, "disableActions" | "wrapNode">`

## createRuntimeEventOperationBindingContext

Kind: `function`
Module: `src/runtimeEventOperationLifecycle.ts`
Source: `src/runtimeEventOperationLifecycle.ts:152:1`

### Signatures

- `(context: Record<string, unknown> | undefined, state: RuntimeEventOperationState) => Record<string, unknown>`
  - context: `Record<string, unknown> | undefined`
  - state: `RuntimeEventOperationState`
  - returns: `Record<string, unknown>`

## createRuntimeEventOperationLifecycle

Kind: `function`
Module: `src/runtimeEventOperationLifecycle.ts`
Source: `src/runtimeEventOperationLifecycle.ts:52:1`

### Signatures

- `(onStateChange: (state: RuntimeEventOperationState) => void) => RuntimeEventOperationLifecycle`
  - onStateChange: `(state: RuntimeEventOperationState) => void`
  - returns: `RuntimeEventOperationLifecycle`

## createRuntimeMemoryStateAdapter

Kind: `function`
Module: `src/runtimeStateAdapter.ts`
Source: `src/runtimeStateAdapter.ts:29:1`

### Signatures

- `(options?: RuntimeMemoryStateAdapterOptions) => StateAdapter`
  - options: `RuntimeMemoryStateAdapterOptions` (optional)
  - returns: `StateAdapter`

## createRuntimeScreenLoaderRequestKey

Kind: `function`
Module: `src/runtimeScreenLoaders.ts`
Source: `src/runtimeScreenLoaders.ts:80:1`

Creates a deterministic loader request key from resolved inputs and declared result slots.

### Signatures

- `(args: { readonly loaders: readonly ScreenDataLoaderDefinition[]; readonly screenId: string; readonly bindingContext?: Record<string, unknown>; readonly capabilityValues?: Readonly<Record<string, BindingValue | undefined>>; readonly resultSlots?: RuntimeBindingResultCache; readonly stateAdapter?: RuntimeBindingResolutionContext["stateAdapter"]; }) => string`
  - args: `{ readonly loaders: readonly ScreenDataLoaderDefinition[]; readonly screenId: string; readonly bindingContext?: Record<string, unknown>; readonly capabilityValues?: Readonly<Record<string, BindingValue | undefined>>; readonly resultSlots?: RuntimeBindingResultCache; readonly stateAdapter?: RuntimeBindingResolutionContext["stateAdapter"]; }`
  - returns: `string`

## createRuntimeScreenOperationLoaderRequestLifecycle

Kind: `function`
Module: `src/runtimeScreenLoaders.ts`
Source: `src/runtimeScreenLoaders.ts:47:1`

Tracks one active screen-loader request per effective dependency key.

### Signatures

- `() => RuntimeScreenOperationLoaderRequestLifecycle`
  - returns: `RuntimeScreenOperationLoaderRequestLifecycle`

## dispatchRuntimeComponentEvent

Kind: `function`
Module: `src/runtimeActionRegistry.ts`
Source: `src/runtimeActionRegistry.ts:108:1`

Executes every matching event invocation through the canonical capability path.

### Signatures

- `(args: RuntimeComponentEventDispatchArgs) => Promise<readonly DataSourceDiagnostic[]>`
  - args: `RuntimeComponentEventDispatchArgs`
  - returns: `Promise<readonly DataSourceDiagnostic[]>`

## dispatchRuntimeComponentEventWithReporting

Kind: `function`
Module: `src/runtimeEventExecution.ts`
Source: `src/runtimeEventExecution.ts:13:1`

### Signatures

- `(args: RuntimeComponentEventDispatchArgs & RuntimeEventDiagnosticsReporter) => Promise<readonly DataSourceDiagnostic[]>`
  - args: `RuntimeComponentEventDispatchArgs & RuntimeEventDiagnosticsReporter`
  - returns: `Promise<readonly DataSourceDiagnostic[]>`

## executeRuntimeBindingInvocation

Kind: `function`
Module: `src/runtimeBindings.ts`
Source: `src/runtimeBindings.ts:418:1`

Invokes one capability, enriches its successful collection result, and records its declared slot.

### Signatures

- `(invocation: BindingInvocation, context: RuntimeBindingResolutionContext, args?: Pick<RuntimeCapabilityExecutionArgs, "event" | "node" | "signal">, diagnostics?: DataSourceDiagnostic[]) => Promise<RuntimeCapabilityExecutionResult<Readonly<Record<string, string | number | readonly DataOperationFailureOutcome[] | readonly number[]>>> | undefined>`
  - args: `Pick<RuntimeCapabilityExecutionArgs, "event" | "node" | "signal">` (optional)
  - context: `RuntimeBindingResolutionContext`
  - diagnostics: `DataSourceDiagnostic[]` (optional)
  - invocation: `BindingInvocation`
  - returns: `Promise<RuntimeCapabilityExecutionResult<Readonly<Record<string, string | number | readonly DataOperationFailureOutcome[] | readonly number[]>>> | undefined>`

## executeRuntimeScreenOperationLoaders

Kind: `function`
Module: `src/runtimeScreenLoaders.ts`
Source: `src/runtimeScreenLoaders.ts:123:1`

Executes screen loaders through the same invocation and result-slot machinery as events.

### Signatures

- `(args: { readonly loaders: readonly ScreenDataLoaderDefinition[]; readonly screen: ScreenSpec; readonly bindingContext?: Record<string, unknown>; readonly capabilityValues?: Readonly<Record<string, BindingValue | undefined>>; readonly executeCapability?: RuntimeCapabilityExecutor; readonly resultSlots?: RuntimeBindingResultCache; readonly stateAdapter?: RuntimeBindingResolutionContext["stateAdapter"]; }) => Promise<RuntimeScreenOperationLoaderExecutionResult>`
  - args: `{ readonly loaders: readonly ScreenDataLoaderDefinition[]; readonly screen: ScreenSpec; readonly bindingContext?: Record<string, unknown>; readonly capabilityValues?: Readonly<Record<string, BindingValue | undefined>>; readonly executeCapability?: RuntimeCapabilityExecutor; readonly resultSlots?: RuntimeBindingResultCache; readonly stateAdapter?: RuntimeBindingResolutionContext["stateAdapter"]; }`
  - returns: `Promise<RuntimeScreenOperationLoaderExecutionResult>`

## findBindingCapabilityOption

Kind: `function`
Module: `src/features/bindingMetadata/findBindingCapabilityOption.ts`
Source: `src/features/bindingMetadata/findBindingCapabilityOption.ts:6:1`

Find a selected capability option without coupling the lookup to any host-owned catalog.

### Signatures

- `(options: readonly BindingCapabilityOption[], capability: `${string}.${string}`) => BindingCapabilityOption | undefined`
  - capability: ``${string}.${string}``
  - options: `readonly BindingCapabilityOption[]`
  - returns: `BindingCapabilityOption | undefined`

## IDLE_RUNTIME_EVENT_OPERATION_STATE

Kind: `value`
Module: `src/runtimeEventOperationLifecycle.ts`
Source: `src/runtimeEventOperationLifecycle.ts:40:14`

## isRuntimeContextCapabilityOutputPath

Kind: `function`
Module: `src/capabilities/resolveRuntimeContextCapability.ts`
Source: `src/capabilities/resolveRuntimeContextCapability.ts:46:1`

Determines whether a dot-separated path is exposed by a capability output schema.

### Signatures

- `(args: { readonly capability: Capability; readonly path: string; }) => boolean`
  - args: `{ readonly capability: Capability; readonly path: string; }`
  - returns: `boolean`

## ManifestContext

Kind: `value`
Module: `src/ManifestContext.tsx`
Source: `src/ManifestContext.tsx:16:14`

## ManifestProvider

Kind: `function`
Module: `src/ManifestContext.tsx`
Source: `src/ManifestContext.tsx:21:1`

Owns the state adapter and write sequences shared by every screen of one application tree.

### Signatures

- `(props: ManifestContextValue & { children: React.ReactNode; }) => React.JSX.Element`
  - props: `ManifestContextValue & { children: React.ReactNode; }`
  - returns: `React.JSX.Element`

## mergeRuntimeRendererConfig

Kind: `function`
Module: `src/RuntimeRendererConfig.tsx`
Source: `src/RuntimeRendererConfig.tsx:132:1`

### Signatures

- `(localConfig: RuntimeRendererConfig | undefined, inheritedConfig: RuntimeRendererConfig | undefined) => RuntimeRendererConfig`
  - inheritedConfig: `RuntimeRendererConfig | undefined`
  - localConfig: `RuntimeRendererConfig | undefined`
  - returns: `RuntimeRendererConfig`

## projectBindingInputFieldMetadata

Kind: `function`
Module: `src/features/bindingMetadata/projectBindingInputFieldMetadata.ts`
Source: `src/features/bindingMetadata/projectBindingInputFieldMetadata.ts:22:1`

Project host-owned metadata from an already selected capability option.

The option is neither changed nor annotated: hosts receive an overlay they can apply in their own
presentation model. Inline and API-local referenced schemas are resolved only to provide
projection context.

### Signatures

- `(args: { readonly apis: ApiDefinitionRegistry; readonly option: BindingCapabilityOption; readonly project: (context: BindingInputFieldMetadataProjectionContext) => TMetadata; }) => readonly BindingInputFieldMetadataProjection<TMetadata>[]`
  - args: `{ readonly apis: ApiDefinitionRegistry; readonly option: BindingCapabilityOption; readonly project: (context: BindingInputFieldMetadataProjectionContext) => TMetadata; }`
  - returns: `readonly BindingInputFieldMetadataProjection<TMetadata>[]`

## projectRuntimeOperationFailureDetail

Kind: `function`
Module: `src/features/apiCapabilities/projectRuntimeOperationFailureDetail.ts`
Source: `src/features/apiCapabilities/projectRuntimeOperationFailureDetail.ts:18:1`

Projects only declared, typed details from an exact API failure response.

A host transport supplies the invoked operation, response status and parsed body. The returned
value belongs only on a failed Runtime capability result; it never contains the body, a server
message or an undeclared field.

### Signatures

- `(args: { readonly body: unknown; readonly operation: DataOperationConfig; readonly status: number; }) => Readonly<Record<string, string | number | readonly DataOperationFailureOutcome[] | readonly number[]>> | undefined`
  - args: `{ readonly body: unknown; readonly operation: DataOperationConfig; readonly status: number; }`
  - returns: `Readonly<Record<string, string | number | readonly DataOperationFailureOutcome[] | readonly number[]>> | undefined`

## resolveBindingInputMap

Kind: `function`
Module: `src/runtimeBindings.ts`
Source: `src/runtimeBindings.ts:398:1`

Resolves an invocation input map recursively.

### Signatures

- `(input: Readonly<Record<string, BindingExpression>> | undefined, context: RuntimeBindingResolutionContext, diagnostics?: DataSourceDiagnostic[]) => Promise<import("@ankhorage/contracts").SerializableValue | undefined>`
  - context: `RuntimeBindingResolutionContext`
  - diagnostics: `DataSourceDiagnostic[]` (optional)
  - input: `Readonly<Record<string, BindingExpression>> | undefined`
  - returns: `Promise<import("@ankhorage/contracts").SerializableValue | undefined>`

## resolveBindingInputMapSync

Kind: `function`
Module: `src/runtimeBindings.ts`
Source: `src/runtimeBindings.ts:409:1`

Resolves an invocation input map without executing a capability.

### Signatures

- `(input: Readonly<Record<string, BindingExpression>> | undefined, context: RuntimeBindingResolutionContext, diagnostics?: DataSourceDiagnostic[]) => import("@ankhorage/contracts").SerializableValue | undefined`
  - context: `RuntimeBindingResolutionContext`
  - diagnostics: `DataSourceDiagnostic[]` (optional)
  - input: `Readonly<Record<string, BindingExpression>> | undefined`
  - returns: `import("@ankhorage/contracts").SerializableValue | undefined`

## resolveRuntimeActionValue

Kind: `function`
Module: `src/runtimeActionRegistry.ts`
Source: `src/runtimeActionRegistry.ts:165:1`

Resolves an authored expression-shaped payload for imperative consumers.

### Signatures

- `(value: BindingExpression, args: RuntimeActionResolutionArgs) => import("@ankhorage/contracts").SerializableValue | undefined`
  - args: `RuntimeActionResolutionArgs`
  - value: `BindingExpression`
  - returns: `import("@ankhorage/contracts").SerializableValue | undefined`

## resolveRuntimeBindingExpression

Kind: `function`
Module: `src/runtimeBindings.ts`
Source: `src/runtimeBindings.ts:125:1`

Resolves one recursive Contracts expression, executing a capability only when needed.

### Signatures

- `(expression: BindingExpression, context: RuntimeBindingResolutionContext, diagnostics?: DataSourceDiagnostic[]) => Promise<import("@ankhorage/contracts").SerializableValue | undefined>`
  - context: `RuntimeBindingResolutionContext`
  - diagnostics: `DataSourceDiagnostic[]` (optional)
  - expression: `BindingExpression`
  - returns: `Promise<import("@ankhorage/contracts").SerializableValue | undefined>`

## resolveRuntimeBindingExpressionSync

Kind: `function`
Module: `src/runtimeBindings.ts`
Source: `src/runtimeBindings.ts:178:1`

Resolves one expression without side effects for synchronous rendering.

### Signatures

- `(expression: BindingExpression, context: RuntimeBindingResolutionContext, diagnostics?: DataSourceDiagnostic[]) => import("@ankhorage/contracts").SerializableValue | undefined`
  - context: `RuntimeBindingResolutionContext`
  - diagnostics: `DataSourceDiagnostic[]` (optional)
  - expression: `BindingExpression`
  - returns: `import("@ankhorage/contracts").SerializableValue | undefined`

## resolveRuntimeBindings

Kind: `function`
Module: `src/runtimeBindings.ts`
Source: `src/runtimeBindings.ts:102:1`

Resolves property bindings using only already materialized capability values.

### Signatures

- `(args: RuntimeBindingResolutionArgs) => RuntimeBindingResolutionResult`
  - args: `RuntimeBindingResolutionArgs`
  - returns: `RuntimeBindingResolutionResult`

## resolveRuntimeBindingsAsync

Kind: `function`
Module: `src/runtimeBindings.ts`
Source: `src/runtimeBindings.ts:89:1`

Resolves every property binding through the canonical expression boundary.

### Signatures

- `(args: RuntimeBindingResolutionArgs) => Promise<RuntimeBindingResolutionResult>`
  - args: `RuntimeBindingResolutionArgs`
  - returns: `Promise<RuntimeBindingResolutionResult>`

## resolveRuntimeBindingValue

Kind: `function`
Module: `src/runtimeBindings.ts`
Source: `src/runtimeBindings.ts:238:1`

Resolves a property binding expression.

### Signatures

- `(binding: PropBinding, context: RuntimeBindingResolutionContext, diagnostics?: DataSourceDiagnostic[]) => Promise<import("@ankhorage/contracts").SerializableValue | undefined>`
  - binding: `PropBinding`
  - context: `RuntimeBindingResolutionContext`
  - diagnostics: `DataSourceDiagnostic[]` (optional)
  - returns: `Promise<import("@ankhorage/contracts").SerializableValue | undefined>`

## resolveRuntimeBindingValueSync

Kind: `function`
Module: `src/runtimeBindings.ts`
Source: `src/runtimeBindings.ts:274:1`

Resolves a property binding expression without executing a capability.

### Signatures

- `(binding: PropBinding, context: RuntimeBindingResolutionContext, diagnostics?: DataSourceDiagnostic[]) => import("@ankhorage/contracts").SerializableValue | undefined`
  - binding: `PropBinding`
  - context: `RuntimeBindingResolutionContext`
  - diagnostics: `DataSourceDiagnostic[]` (optional)
  - returns: `import("@ankhorage/contracts").SerializableValue | undefined`

## resolveRuntimeContextCapability

Kind: `function`
Module: `src/capabilities/resolveRuntimeContextCapability.ts`
Source: `src/capabilities/resolveRuntimeContextCapability.ts:17:1`

Materializes a Runtime-owned context capability for the active renderer scope.

### Signatures

- `(args: { readonly id: string; readonly repeatSourceSchema?: DataSchema; }) => RuntimeContextCapabilityResolution`
  - args: `{ readonly id: string; readonly repeatSourceSchema?: DataSchema; }`
  - returns: `RuntimeContextCapabilityResolution`

## resolveRuntimeEventOperationErrorMessage

Kind: `function`
Module: `src/runtimeEventOperationLifecycle.ts`
Source: `src/runtimeEventOperationLifecycle.ts:168:1`

Returns the credential-safe error copy exposed through the public renderer context.

### Signatures

- `(_diagnostics: readonly DataSourceDiagnostic[]) => string`
  - _diagnostics: `readonly DataSourceDiagnostic[]`
  - returns: `string`

## resolveScreenOperationLoaders

Kind: `function`
Module: `src/runtimeScreenLoaders.ts`
Source: `src/runtimeScreenLoaders.ts:73:1`

Returns the portable capability invocations authored on a screen.

### Signatures

- `(screen: ScreenSpec) => readonly import("@ankhorage/contracts").BindingInvocation[]`
  - screen: `ScreenSpec`
  - returns: `readonly import("@ankhorage/contracts").BindingInvocation[]`

## RuntimeActionRegistry

Kind: `type`
Module: `src/runtimeActionRegistry.ts`
Source: `src/runtimeActionRegistry.ts:39:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| dispatchComponentEvent | method | `(args: RuntimeComponentEventDispatchArgs) => Promise<void>` | yes |  |

## RuntimeActionResolutionArgs

Kind: `type`
Module: `src/runtimeActionRegistry.ts`
Source: `src/runtimeActionRegistry.ts:49:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| context | property | `Record<string, unknown> \| undefined` | no |  |
| event | property | `ComponentEventDto<string, object>` | yes |  |
| resultSlots | property | `Readonly<Record<string, import("@ankhorage/contracts").SerializableValue \| undefined>> \| undefined` | no |  |
| state | property | `Record<string, unknown> \| undefined` | no |  |

## RuntimeActionResolutionScope

Kind: `type`
Module: `src/runtimeActionRegistry.ts`
Source: `src/runtimeActionRegistry.ts:43:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| context | property | `Record<string, unknown> \| undefined` | no |  |
| resultSlots | property | `Readonly<Record<string, import("@ankhorage/contracts").SerializableValue \| undefined>> \| undefined` | no |  |
| state | property | `Record<string, unknown> \| undefined` | no |  |

## RuntimeApiCapabilityExecutorOptions

Kind: `type`
Module: `src/runtimeApiCapabilities.ts`
Source: `src/runtimeApiCapabilities.ts:18:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| apis | property | `ApiDefinitionRegistry` | yes |  |
| credentialResolver | property | `EndpointTestCredentialResolver \| undefined` | no | Resolves credential references only within a trusted host execution boundary. |
| fetch | property | `EndpointTestFetch \| undefined` | no |  |
| operationTransport | property | `RuntimeApiOperationTransport \| undefined` | no | Delegates one declared operation to a trusted host without disclosing its upstream target or credentials. |

## RuntimeApiOperationTransport

Kind: `unknown`
Module: `src/runtimeApiCapabilities.ts`
Source: `src/runtimeApiCapabilities.ts:43:1`

A host-owned external-operation boundary that accepts identity, declaration and validated input.

On a parsed non-success response, the transport may pass its exact status, body and `operation`
to `projectRuntimeOperationFailureDetail`, then attach that value only to an `ok: false` result.

## RuntimeApiOperationTransportInput

Kind: `type`
Module: `src/runtimeApiCapabilities.ts`
Source: `src/runtimeApiCapabilities.ts:28:1`

The only client-to-host data required to execute a declared external API operation.

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| apiId | property | `string` | yes |  |
| endpointId | property | `string` | yes |  |
| input | property | `Readonly<Record<string, import("@ankhorage/contracts").SerializableValue>>` | yes |  |
| operation | property | `DataOperationConfig` | yes |  |
| operationId | property | `string` | yes |  |

## RuntimeAuthoringBounds

Kind: `type`
Module: `src/runtimeAuthoringOverlay.ts`
Source: `src/runtimeAuthoringOverlay.ts:9:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| height | property | `number` | yes |  |
| width | property | `number` | yes |  |
| x | property | `number` | yes |  |
| y | property | `number` | yes |  |

## RuntimeAuthoringComponentIdentity

Kind: `type`
Module: `src/runtimeAuthoringOverlay.ts`
Source: `src/runtimeAuthoringOverlay.ts:18:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| componentId | property | `string` | yes |  |
| node | property | `UiNode` | yes |  |

## RuntimeAuthoringGestureDisposition

Kind: `unknown`
Module: `src/runtimeAuthoringOverlay.ts`
Source: `src/runtimeAuthoringOverlay.ts:16:1`

## RuntimeAuthoringMode

Kind: `unknown`
Module: `src/runtimeAuthoringOverlay.ts`
Source: `src/runtimeAuthoringOverlay.ts:7:1`

## RuntimeAuthoringOverlayAdapter

Kind: `type`
Module: `src/runtimeAuthoringOverlay.ts`
Source: `src/runtimeAuthoringOverlay.ts:30:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| arbitrateGesture | property | `((args: RuntimeAuthoringComponentIdentity & { readonly input: unknown; }) => RuntimeAuthoringGestureDisposition) \| undefined` | no |  |
| getComponentId | property | `(node: UiNode) => string \| undefined` | yes |  |
| hitTest | property | `((args: RuntimeAuthoringComponentIdentity & { readonly input: unknown; }) => boolean) \| undefined` | no |  |
| mode | property | `RuntimeAuthoringMode` | yes |  |
| onBounds | property | `((args: RuntimeAuthoringComponentIdentity & { readonly bounds: RuntimeAuthoringBounds; }) => void) \| undefined` | no |  |
| wrapNode | property | `(args: RuntimeAuthoringOverlayNodeArgs) => React.ReactNode` | yes |  |

## RuntimeAuthoringOverlayNodeArgs

Kind: `type`
Module: `src/runtimeAuthoringOverlay.ts`
Source: `src/runtimeAuthoringOverlay.ts:23:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| arbitrateGesture | property | `(input: unknown) => RuntimeAuthoringGestureDisposition` | yes |  |
| component | property | `RuntimeAuthoringComponentIdentity` | yes |  |
| isRoot | property | `boolean` | yes |  |
| node | property | `UiNode` | yes |  |
| rendered | property | `React.ReactNode` | yes |  |
| reportBounds | property | `(bounds: RuntimeAuthoringBounds) => void` | yes |  |
| select | property | `(input: unknown) => boolean` | yes |  |

## RuntimeBindingResolutionArgs

Kind: `type`
Module: `src/runtimeBindings.ts`
Source: `src/runtimeBindings.ts:78:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| capabilityValues | property | `Readonly<Record<string, import("@ankhorage/contracts").SerializableValue \| undefined>> \| undefined` | no |  |
| context | property | `Record<string, unknown> \| undefined` | no |  |
| dataBindings | property | `ComponentDataBindingRegistry \| undefined` | no |  |
| event | property | `ComponentEventDto<string, object> \| undefined` | no |  |
| executeCapability | property | `RuntimeCapabilityExecutor \| undefined` | no |  |
| node | property | `UiNode` | yes |  |
| props | property | `Record<string, unknown>` | yes |  |
| resultLifecycle | property | `Readonly<Record<string, BindingLifecycleState>> \| undefined` | no |  |
| resultSlots | property | `Readonly<Record<string, import("@ankhorage/contracts").SerializableValue \| undefined>> \| undefined` | no |  |
| stateAdapter | property | `StateAdapter \| undefined` | no |  |
| writeResultSlot | property | `RuntimeBindingResultWriter \| undefined` | no |  |

## RuntimeBindingResolutionContext

Kind: `type`
Module: `src/runtimeBindings.ts`
Source: `src/runtimeBindings.ts:66:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| capabilityValues | property | `Readonly<Record<string, import("@ankhorage/contracts").SerializableValue \| undefined>> \| undefined` | no |  |
| context | property | `Record<string, unknown> \| undefined` | no |  |
| dataBindings | property | `ComponentDataBindingRegistry \| undefined` | no |  |
| event | property | `ComponentEventDto<string, object> \| undefined` | no |  |
| executeCapability | property | `RuntimeCapabilityExecutor \| undefined` | no |  |
| resultLifecycle | property | `Readonly<Record<string, BindingLifecycleState>> \| undefined` | no |  |
| resultSlots | property | `Readonly<Record<string, import("@ankhorage/contracts").SerializableValue \| undefined>> \| undefined` | no |  |
| stateAdapter | property | `StateAdapter \| undefined` | no |  |
| writeResultSlot | property | `RuntimeBindingResultWriter \| undefined` | no |  |

## RuntimeBindingResolutionResult

Kind: `type`
Module: `src/runtimeBindings.ts`
Source: `src/runtimeBindings.ts:83:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| diagnostics | property | `readonly DataSourceDiagnostic[]` | yes |  |
| props | property | `Record<string, unknown>` | yes |  |

## RuntimeBindingResultCache

Kind: `unknown`
Module: `src/runtimeBindings.ts`
Source: `src/runtimeBindings.ts:26:1`

## RuntimeBindingResultLifecycle

Kind: `unknown`
Module: `src/runtimeBindings.ts`
Source: `src/runtimeBindings.ts:27:1`

## RuntimeBindingResultWriter

Kind: `unknown`
Module: `src/runtimeBindings.ts`
Source: `src/runtimeBindings.ts:28:1`

## RuntimeCapabilityExecutionArgs

Kind: `type`
Module: `src/runtimeBindings.ts`
Source: `src/runtimeBindings.ts:30:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| capability | property | ``${string}.${string}`` | yes |  |
| event | property | `ComponentEventDto<string, object> \| undefined` | no |  |
| input | property | `import("@ankhorage/contracts").SerializableValue \| undefined` | no |  |
| node | property | `UiNode \| undefined` | no |  |
| signal | property | `AbortSignal \| undefined` | no |  |

## RuntimeCapabilityExecutionResult

Kind: `unknown`
Module: `src/runtimeBindings.ts`
Source: `src/runtimeBindings.ts:52:1`

## RuntimeCapabilityExecutor

Kind: `unknown`
Module: `src/runtimeBindings.ts`
Source: `src/runtimeBindings.ts:62:1`

## RuntimeCapabilityExecutorComposition

Kind: `type`
Module: `src/runtimeCapabilityExecutor.ts`
Source: `src/runtimeCapabilityExecutor.ts:12:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| apiCapabilityExecutor | property | `RuntimeCapabilityExecutor \| undefined` | no |  |
| capabilityExecutor | property | `RuntimeCapabilityExecutor \| undefined` | no |  |
| flowPort | property | `RuntimeFlowPort \| undefined` | no |  |
| stateAdapter | property | `StateAdapter \| undefined` | no |  |

## RuntimeCapabilityFailureResult

Kind: `type`
Module: `src/runtimeBindings.ts`
Source: `src/runtimeBindings.ts:44:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| diagnostics | property | `readonly DataSourceDiagnostic[]` | yes |  |
| failureDetail | property | `TFailureDetail \| undefined` | no |  |
| ok | property | `false` | yes |  |

## RuntimeComponentEventDispatchArgs

Kind: `type`
Module: `src/runtimeActionRegistry.ts`
Source: `src/runtimeActionRegistry.ts:53:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| apis | property | `ApiDefinitionRegistry \| undefined` | no |  |
| context | property | `Record<string, unknown> \| undefined` | no |  |
| dataBindings | property | `ComponentDataBindingRegistry \| undefined` | no |  |
| event | property | `ComponentEventDto<string, object>` | yes |  |
| eventName | property | `string \| undefined` | no |  |
| eventOperationLifecycle | property | `RuntimeEventOperationLifecycle \| undefined` | no |  |
| executeCapability | property | `RuntimeCapabilityExecutor \| undefined` | no |  |
| invocationSchedulingContext | property | `RuntimeInvocationSchedulingContext \| undefined` | no |  |
| node | property | `UiNode` | yes |  |
| resultSlots | property | `Readonly<Record<string, import("@ankhorage/contracts").SerializableValue \| undefined>> \| undefined` | no |  |
| searchSessions | property | `SearchSessions \| undefined` | no | Federated searches of the owning renderer; search bindings fail without them. |
| signal | property | `AbortSignal \| undefined` | no |  |
| state | property | `Record<string, unknown> \| undefined` | no |  |
| stateAdapter | property | `import("@ankhorage/contracts").StateAdapter \| undefined` | no |  |
| writeResultSlot | property | `RuntimeBindingResultWriter \| undefined` | no |  |
| writeSequences | property | `WriteSequences \| undefined` | no | Write sequences of the owning application instance; sequence bindings fail without them. |

## RuntimeContextCapabilityId

Kind: `unknown`
Module: `src/capabilities/resolveRuntimeContextCapability.ts`
Source: `src/capabilities/resolveRuntimeContextCapability.ts:6:1`

## RuntimeContextCapabilityResolution

Kind: `unknown`
Module: `src/capabilities/resolveRuntimeContextCapability.ts`
Source: `src/capabilities/resolveRuntimeContextCapability.ts:9:1`

## RuntimeEventCapabilityResolver

Kind: `unknown`
Module: `src/runtimeActionRegistry.ts`
Source: `src/runtimeActionRegistry.ts:34:1`

## RuntimeEventDiagnosticsReporter

Kind: `type`
Module: `src/runtimeEventExecution.ts`
Source: `src/runtimeEventExecution.ts:8:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| consoleImpl | property | `Pick<Console, "error" \| "warn"> \| undefined` | no |  |
| onDiagnostics | property | `((diagnostics: readonly DataSourceDiagnostic[]) => void) \| undefined` | no |  |

## RuntimeEventOperationInvocation

Kind: `type`
Module: `src/runtimeEventOperationLifecycle.ts`
Source: `src/runtimeEventOperationLifecycle.ts:21:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| id | property | `number` | yes |  |

## RuntimeEventOperationLifecycle

Kind: `type`
Module: `src/runtimeEventOperationLifecycle.ts`
Source: `src/runtimeEventOperationLifecycle.ts:25:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| cancel | method | `(invocation: RuntimeEventOperationInvocation) => void` | yes |  |
| fail | method | `(invocation: RuntimeEventOperationInvocation, message: string, errorCode?: string, failureDetail?: RuntimeOperationFailureDetail) => void` | yes |  |
| start | method | `(args: { readonly capability: Capability["id"]; readonly nodeId: string; }) => RuntimeEventOperationInvocation \| undefined` | yes |  |
| succeed | method | `(invocation: RuntimeEventOperationInvocation) => void` | yes |  |

## RuntimeEventOperationState

Kind: `type`
Module: `src/runtimeEventOperationLifecycle.ts`
Source: `src/runtimeEventOperationLifecycle.ts:9:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| capability | property | ``${string}.${string}` \| undefined` | no |  |
| errorCode | property | `string \| undefined` | no |  |
| errorMessage | property | `string` | yes |  |
| failureDetail | property | `Readonly<Record<string, string \| number \| readonly import("@ankhorage/contracts").DataOperationFailureOutcome[] \| readonly number[]>> \| undefined` | no |  |
| loading | property | `boolean` | yes |  |
| nodeId | property | `string \| undefined` | no |  |
| status | property | `RuntimeEventOperationStatus` | yes |  |

## RuntimeEventOperationStatus

Kind: `unknown`
Module: `src/runtimeEventOperationLifecycle.ts`
Source: `src/runtimeEventOperationLifecycle.ts:7:1`

## RuntimeEventPropWrapArgs

Kind: `type`
Module: `src/runtimeActionRegistry.ts`
Source: `src/runtimeActionRegistry.ts:72:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| componentMeta | property | `UiComponentMeta \| undefined` | no | Published metadata of the node's component; explicitly payloadless events dispatch `{}`. |
| context | property | `Record<string, unknown> \| undefined` | no |  |
| dataBindings | property | `ComponentDataBindingRegistry \| undefined` | no |  |
| disableActions | property | `boolean` | yes |  |
| dispatchComponentEvent | property | `(args: RuntimeComponentEventDispatchArgs) => Promise<void> \| void` | yes |  |
| node | property | `UiNode` | yes |  |
| props | property | `Record<string, unknown>` | yes |  |
| resolveEventCapability | property | `RuntimeEventCapabilityResolver \| undefined` | no |  |
| resultSlots | property | `Readonly<Record<string, import("@ankhorage/contracts").SerializableValue \| undefined>> \| undefined` | no |  |
| state | property | `Record<string, unknown> \| undefined` | no |  |

## RuntimeFlowPort

Kind: `type`
Module: `src/types/runtimeFlow.ts`
Source: `src/types/runtimeFlow.ts:17:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| cancelAsync | property | `(runId: string) => Promise<FlowRunSnapshot \| undefined>` | yes |  |
| eventsAsync | property | `(request: { readonly afterId: number; readonly runId?: string; }) => Promise<readonly FlowRunEvent[]>` | yes |  |
| resolveApprovalAsync | property | `(request: { readonly approvalId: string; readonly approved: boolean; }) => Promise<FlowApprovalRequest \| undefined>` | yes |  |
| startAsync | property | `(request: RuntimeFlowStartRequest) => Promise<FlowRunSnapshot>` | yes | Enforce the exact requested published Flow id/version before any remote side effect. |
| statusAsync | property | `(runId: string) => Promise<FlowRunSnapshot \| undefined>` | yes |  |

## RuntimeFlowStartRequest

Kind: `unknown`
Module: `src/types/runtimeFlow.ts`
Source: `src/types/runtimeFlow.ts:9:1`

## RuntimeMediaAssetResolver

Kind: `unknown`
Module: `src/runtimeMedia.ts`
Source: `src/runtimeMedia.ts:21:1`

## RuntimeMediaAssetResolverArgs

Kind: `type`
Module: `src/runtimeMedia.ts`
Source: `src/runtimeMedia.ts:17:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| asset | property | `MediaAsset` | yes |  |

## RuntimeMemoryStateAdapterOptions

Kind: `type`
Module: `src/runtimeStateAdapter.ts`
Source: `src/runtimeStateAdapter.ts:25:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| initialState | property | `Readonly<Record<string, import("@ankhorage/contracts").SerializableValue>> \| undefined` | no |  |

## RuntimeNodePropsResolver

Kind: `unknown`
Module: `node_modules/@ankhorage/contracts/dist/runtimeCallbacks.d.ts`
Source: `node_modules/@ankhorage/contracts/dist/runtimeCallbacks.d.ts:6:1`

## RuntimeOperationFailureDetail

Kind: `unknown`
Module: `src/runtimeBindings.ts`
Source: `src/runtimeBindings.ts:39:1`

## RuntimeOperationInvalidation

Kind: `type`
Module: `src/types/operationInvalidation.ts`
Source: `src/types/operationInvalidation.ts:2:1`

Names the declared capabilities whose previously read results are no longer authoritative.

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| capabilities | property | `readonly string[]` | yes |  |

## RuntimeOperationInvalidationSource

Kind: `type`
Module: `src/types/operationInvalidation.ts`
Source: `src/types/operationInvalidation.ts:7:1`

Trusted host boundary that announces stale operation results, already scoped to its caller.

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| subscribe | property | `(listener: (invalidation: RuntimeOperationInvalidation) => void) => () => void` | yes | Registers a listener and returns the function that removes it. |

## RuntimeRenderer

Kind: `function`
Module: `src/RuntimeRenderer.tsx`
Source: `src/RuntimeRenderer.tsx:90:1`

### Signatures

- `(props: RuntimeRendererProps) => React.JSX.Element`
  - props: `RuntimeRendererProps`
  - returns: `React.JSX.Element`

## RuntimeRendererConfig

Kind: `type`
Module: `src/RuntimeRendererConfig.tsx`
Source: `src/RuntimeRendererConfig.tsx:46:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| apis | property | `ApiDefinitionRegistry \| undefined` | no | Declared API operations whose `validationError` codes event feedback may expose. |
| bindingContext | property | `Record<string, unknown> \| undefined` | no |  |
| capabilityValues | property | `Readonly<Record<string, import("@ankhorage/contracts").SerializableValue \| undefined>> \| undefined` | no |  |
| componentMeta | property | `Readonly<Record<string, import("@ankhorage/contracts").UiComponentMeta>> \| undefined` | no | Published component metadata; its declared slots decide which authored UI slots render. |
| dataBindings | property | `ComponentDataBindingRegistry \| undefined` | no |  |
| dbAdapter | property | `DbAdapter \| undefined` | no |  |
| dbRealtimeAdapter | property | `DbRealtimeAdapter \| undefined` | no |  |
| disableActions | property | `boolean \| undefined` | no |  |
| eventOperationLifecycle | property | `RuntimeEventOperationLifecycle \| undefined` | no |  |
| eventOperationState | property | `RuntimeEventOperationState \| undefined` | no |  |
| executeCapability | property | `RuntimeCapabilityExecutor \| undefined` | no | Executes side-effecting capabilities in the trusted application host.

API capabilities are never created from manifest configuration by RuntimeScreen. A host that
resolves credentials must compose its server-side resolver and transport here; browser hosts
must not provide credential resolution. |
| flowPort | property | `RuntimeFlowPort \| undefined` | no |  |
| mediaAssets | property | `MediaAssetRegistry \| undefined` | no |  |
| onDiagnostics | property | `((diagnostics: readonly DataSourceDiagnostic[]) => void) \| undefined` | no |  |
| operationInvalidationSource | property | `RuntimeOperationInvalidationSource \| undefined` | no | Lets the trusted host make a mounted `RuntimeScreen` re-read its affected loaders.

Invalidations carry capability identifiers only, so results are still read through
`executeCapability`. The host scopes the source to its caller and keeps its identity stable.
A host that also supplies `writeResultSlot` owns replacement of the slots it writes. |
| registry | property | `Readonly<Record<string, React.ElementType<any, keyof React.JSX.IntrinsicElements>>> \| undefined` | no |  |
| resolveEventCapability | property | `RuntimeEventCapabilityResolver \| undefined` | no |  |
| resolveMediaAsset | property | `RuntimeMediaAssetResolver \| undefined` | no |  |
| resolveNodeProps | property | `RuntimeNodePropsResolver \| undefined` | no |  |
| resultLifecycle | property | `Readonly<Record<string, import("@ankhorage/contracts").BindingLifecycleState>> \| undefined` | no |  |
| resultSlots | property | `Readonly<Record<string, import("@ankhorage/contracts").SerializableValue \| undefined>> \| undefined` | no |  |
| searchSessions | property | `SearchSessions \| undefined` | no | Federated searches of the root renderer or screen that owns the result slots. |
| stateAdapter | property | `StateAdapter \| undefined` | no |  |
| wrapNode | property | `((args: RuntimeRendererWrapArgs) => React.ReactNode) \| undefined` | no |  |
| writeResultSlot | property | `RuntimeBindingResultWriter \| undefined` | no |  |
| writeSequences | property | `WriteSequences \| undefined` | no | Write sequences of the application instance, supplied by its provider or root renderer. |

## RuntimeRendererConfigProvider

Kind: `function`
Module: `src/RuntimeRendererConfig.tsx`
Source: `src/RuntimeRendererConfig.tsx:182:1`

### Signatures

- `(props: { children: React.ReactNode; value: RuntimeRendererConfig; replace?: boolean; }) => React.JSX.Element`
  - props: `{ children: React.ReactNode; value: RuntimeRendererConfig; replace?: boolean; }`
  - returns: `React.JSX.Element`

## RuntimeRendererProps

Kind: `type`
Module: `src/RuntimeRenderer.tsx`
Source: `src/RuntimeRenderer.tsx:68:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| bindingContext | property | `Record<string, unknown> \| undefined` | no |  |
| capabilityValues | property | `Readonly<Record<string, import("@ankhorage/contracts").SerializableValue \| undefined>> \| undefined` | no |  |
| componentMeta | property | `Readonly<Record<string, import("@ankhorage/contracts").UiComponentMeta>> \| undefined` | no |  |
| dataBindings | property | `ComponentDataBindingRegistry \| undefined` | no |  |
| dbAdapter | property | `DbAdapter \| undefined` | no |  |
| dbRealtimeAdapter | property | `DbRealtimeAdapter \| undefined` | no |  |
| disableActions | property | `boolean \| undefined` | no |  |
| executeCapability | property | `RuntimeCapabilityExecutor \| undefined` | no |  |
| isRoot | property | `boolean \| undefined` | no |  |
| mediaAssets | property | `MediaAssetRegistry \| undefined` | no |  |
| node | property | `UiNode` | yes |  |
| onDiagnostics | property | `((diagnostics: readonly DataSourceDiagnostic[]) => void) \| undefined` | no |  |
| registry | property | `Readonly<Record<string, React.ElementType<any, keyof React.JSX.IntrinsicElements>>> \| undefined` | no |  |
| resolveEventCapability | property | `RuntimeEventCapabilityResolver \| undefined` | no |  |
| resolveMediaAsset | property | `RuntimeMediaAssetResolver \| undefined` | no |  |
| resultLifecycle | property | `Readonly<Record<string, import("@ankhorage/contracts").BindingLifecycleState>> \| undefined` | no |  |
| resultSlots | property | `Readonly<Record<string, import("@ankhorage/contracts").SerializableValue \| undefined>> \| undefined` | no |  |
| stateAdapter | property | `StateAdapter \| undefined` | no |  |
| wrapNode | property | `((args: RuntimeRendererWrapArgs) => React.ReactNode) \| undefined` | no |  |

## RuntimeRendererWrapArgs

Kind: `type`
Module: `src/RuntimeRendererConfig.tsx`
Source: `src/RuntimeRendererConfig.tsx:40:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| isRoot | property | `boolean` | yes |  |
| node | property | `UiNode` | yes |  |
| rendered | property | `React.ReactNode` | yes |  |

## RuntimeResolvedMediaAsset

Kind: `type`
Module: `src/runtimeMedia.ts`
Source: `src/runtimeMedia.ts:10:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| asset | property | `MediaAsset` | yes |  |
| kind | property | `"audio" \| "video" \| "image" \| "font" \| "file"` | yes |  |
| payload | property | `RuntimeResolvedMediaValue` | yes |  |
| reference | property | `MediaAssetReference` | yes |  |

## RuntimeResolvedMediaValue

Kind: `unknown`
Module: `src/runtimeMedia.ts`
Source: `src/runtimeMedia.ts:8:1`

## RuntimeResolveNodePropsArgs

Kind: `type`
Module: `node_modules/@ankhorage/contracts/dist/runtimeCallbacks.d.ts`
Source: `node_modules/@ankhorage/contracts/dist/runtimeCallbacks.d.ts:2:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| node | property | `UiNode` | yes |  |
| props | property | `Record<string, unknown>` | yes |  |

## RuntimeScreen

Kind: `function`
Module: `src/RuntimeScreen.tsx`
Source: `src/RuntimeScreen.tsx:27:1`

### Signatures

- `(props: RuntimeScreenProps) => React.JSX.Element`
  - props: `RuntimeScreenProps`
  - returns: `React.JSX.Element`

## RuntimeScreenOperationLoaderExecutionResult

Kind: `type`
Module: `src/runtimeScreenLoaders.ts`
Source: `src/runtimeScreenLoaders.ts:32:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| dependencyKey | property | `string` | yes |  |
| diagnostics | property | `readonly DataSourceDiagnostic[]` | yes |  |
| resultLifecycle | property | `Readonly<Record<string, BindingLifecycleState>>` | yes |  |
| resultSlots | property | `Readonly<Record<string, import("@ankhorage/contracts").SerializableValue \| undefined>>` | yes |  |

## RuntimeScreenOperationLoaderState

Kind: `type`
Module: `src/runtimeScreenLoaders.ts`
Source: `src/runtimeScreenLoaders.ts:24:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| dependencyKey | property | `string` | yes |  |
| diagnostics | property | `readonly DataSourceDiagnostic[]` | yes |  |
| renderVersion | property | `number` | yes |  |
| resultLifecycle | property | `Readonly<Record<string, BindingLifecycleState>>` | yes |  |
| resultSlots | property | `Readonly<Record<string, import("@ankhorage/contracts").SerializableValue \| undefined>>` | yes |  |

## RuntimeScreenProps

Kind: `type`
Module: `src/RuntimeScreen.tsx`
Source: `src/RuntimeScreen.tsx:20:1`

### Members

| Name | Kind | Type | Required | Description |
| --- | --- | --- | --- | --- |
| manifest | property | `AppManifest` | yes |  |
| registry | property | `Readonly<Record<string, React.ElementType<any, keyof React.JSX.IntrinsicElements>>> \| undefined` | no |  |
| screen | property | `ScreenSpec` | yes |  |
| stateAdapter | property | `StateAdapter \| undefined` | no |  |

## shouldRenderRuntimeRepeatEmptyState

Kind: `function`
Module: `src/runtimeRepeatEmptyState.ts`
Source: `src/runtimeRepeatEmptyState.ts:3:1`

### Signatures

- `(args: { readonly diagnostics?: readonly DataSourceDiagnostic[]; readonly items?: readonly BindingValue[]; readonly status?: "pending" | "ready"; }) => boolean`
  - args: `{ readonly diagnostics?: readonly DataSourceDiagnostic[]; readonly items?: readonly BindingValue[]; readonly status?: "pending" | "ready"; }`
  - returns: `boolean`

## useClipboardWriter

Kind: `function`
Module: `src/useClipboardWriter.ts`
Source: `src/useClipboardWriter.ts:7:1`

Reads an optional host clipboard writer so components can report unavailable access without a local fallback.

### Signatures

- `() => ClipboardWriter | undefined`
  - returns: `ClipboardWriter | undefined`

## useManifest

Kind: `function`
Module: `src/ManifestContext.tsx`
Source: `src/ManifestContext.tsx:46:1`

Returns the active application manifest from the owning Runtime provider.

### Signatures

- `() => AppManifest`
  - returns: `AppManifest`

## useManifestContext

Kind: `function`
Module: `src/ManifestContext.tsx`
Source: `src/ManifestContext.tsx:55:1`

Returns the active manifest scope, including its application-lifetime state adapter.

### Signatures

- `() => ManifestContextValue & { readonly writeSequences?: WriteSequences; }`
  - returns: `ManifestContextValue & { readonly writeSequences?: WriteSequences; }`

## useOptionalManifestContext

Kind: `function`
Module: `src/ManifestContext.tsx`
Source: `src/ManifestContext.tsx:64:1`

Reads an enclosing manifest scope without requiring hosts to provide one.

### Signatures

- `() => (ManifestContextValue & { readonly writeSequences?: WriteSequences; }) | null`
  - returns: `(ManifestContextValue & { readonly writeSequences?: WriteSequences; }) | null`

## useRuntimeRendererConfig

Kind: `function`
Module: `src/RuntimeRendererConfig.tsx`
Source: `src/RuntimeRendererConfig.tsx:196:1`

### Signatures

- `() => RuntimeRendererConfig`
  - returns: `RuntimeRendererConfig`

## useRuntimeScreenOperationLoaders

Kind: `function`
Module: `src/runtimeScreenLoaders.ts`
Source: `src/runtimeScreenLoaders.ts:188:1`

Runs screen capability invocations when their serialized request input changes.

A trusted `invalidationSource` additionally re-runs them for the mounted screen when it names a
loaded capability. That refresh keeps current results visible until the new read completes and
does not advance `renderVersion`. The screen-local writer remains available independently, so
ordinary event results stay bound even when the host has no invalidation subscription.

### Signatures

- `(args: { readonly screen: ScreenSpec; readonly bindingContext?: Record<string, unknown>; readonly capabilityValues?: Readonly<Record<string, BindingValue | undefined>>; readonly executeCapability?: RuntimeCapabilityExecutor; readonly invalidationSource?: RuntimeOperationInvalidationSource; readonly resultSlots?: RuntimeBindingResultCache; readonly stateAdapter?: RuntimeBindingResolutionContext["stateAdapter"]; readonly onDiagnostics?: (diagnostics: readonly DataSourceDiagnostic[]) => void; }) => RuntimeScreenOperationLoaderState & { readonly writeResultSlot?: RuntimeBindingResultWriter; }`
  - args: `{ readonly screen: ScreenSpec; readonly bindingContext?: Record<string, unknown>; readonly capabilityValues?: Readonly<Record<string, BindingValue | undefined>>; readonly executeCapability?: RuntimeCapabilityExecutor; readonly invalidationSource?: RuntimeOperationInvalidationSource; readonly resultSlots?: RuntimeBindingResultCache; readonly stateAdapter?: RuntimeBindingResolutionContext["stateAdapter"]; readonly onDiagnostics?: (diagnostics: readonly DataSourceDiagnostic[]) => void; }`
  - returns: `RuntimeScreenOperationLoaderState & { readonly writeResultSlot?: RuntimeBindingResultWriter; }`

## wrapRuntimeEventProps

Kind: `function`
Module: `src/runtimeActionRegistry.ts`
Source: `src/runtimeActionRegistry.ts:115:1`

Wraps component callbacks so manifest event bindings retain the original callback behavior.

### Signatures

- `(args: RuntimeEventPropWrapArgs) => Record<string, unknown>`
  - args: `RuntimeEventPropWrapArgs`
  - returns: `Record<string, unknown>`

## writeClipboardTextAsync

Kind: `function`
Module: `src/writeClipboardTextAsync.ts`
Source: `src/writeClipboardTextAsync.ts:4:1`

Requests a host clipboard write while converting missing and rejected host access into explicit outcomes.

### Signatures

- `(writer: ClipboardWriter | undefined, text: string) => Promise<ClipboardWriteResult>`
  - text: `string`
  - writer: `ClipboardWriter | undefined`
  - returns: `Promise<ClipboardWriteResult>`
