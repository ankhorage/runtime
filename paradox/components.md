# Components

## ClipboardWriterProvider

Source: `src/ClipboardWriterProvider.tsx:7:1`

Supplies the host-owned clipboard writer without selecting a browser or native implementation.

Export paths: `src/index.ts`

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| children | `React.ReactNode \| undefined` | no | — |  |
| writer | `ClipboardWriter` | yes | — |  |

## ManifestContext

Source: `src/ManifestContext.tsx:16:14`

Export paths: `src/index.ts`

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| children | `ReactNode` | no | — |  |
| value | `(import("../../../src/ManifestContext").ManifestContextValue & { readonly writeSequences?: import("../../../src/types/writeSequences").WriteSequences; }) \| null` | yes | — |  |

## ManifestProvider

Source: `src/ManifestContext.tsx:21:1`

Owns the state adapter and write sequences shared by every screen of one application tree.

Export paths: `src/index.ts`

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| activeScreenId | `string \| undefined` | no | — |  |
| children | `React.ReactNode \| undefined` | no | — |  |
| manifest | `AppManifest` | yes | — |  |
| onScreenChange | `(screenId: string) => void \| undefined` | no | — |  |
| stateAdapter | `StateAdapter \| undefined` | no | — |  |

## RuntimeRenderer

Source: `src/RuntimeRenderer.tsx:88:1`

Export paths: `src/index.ts`

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| bindingContext | `Record<string, unknown> \| undefined` | no | — |  |
| capabilityValues | `Readonly<Record<string, BindingValue \| undefined>>` | no | — |  |
| componentMeta | `UiComponentMetaRegistry \| undefined` | no | — |  |
| dataBindings | `ComponentDataBindingRegistry \| undefined` | no | — |  |
| dbAdapter | `DbAdapter \| undefined` | no | — |  |
| dbRealtimeAdapter | `DbRealtimeAdapter \| undefined` | no | — |  |
| disableActions | `boolean \| undefined` | no | — |  |
| executeCapability | `RuntimeCapabilityExecutor \| undefined` | no | — |  |
| isRoot | `boolean \| undefined` | no | — |  |
| mediaAssets | `MediaAssetRegistry \| undefined` | no | — |  |
| node | `UiNode` | yes | — |  |
| onDiagnostics | `(diagnostics: readonly DataSourceDiagnostic[]) => void \| undefined` | no | — |  |
| registry | `ComponentRegistry \| undefined` | no | — |  |
| resolveEventCapability | `RuntimeEventCapabilityResolver \| undefined` | no | — |  |
| resolveMediaAsset | `RuntimeMediaAssetResolver \| undefined` | no | — |  |
| resultLifecycle | `RuntimeBindingResultLifecycle \| undefined` | no | — |  |
| resultSlots | `RuntimeBindingResultCache \| undefined` | no | — |  |
| stateAdapter | `StateAdapter \| undefined` | no | — |  |
| wrapNode | `(args: RuntimeRendererWrapArgs) => React.ReactNode \| undefined` | no | — |  |

## RuntimeRendererConfigProvider

Source: `src/RuntimeRendererConfig.tsx:169:1`

Export paths: `src/index.ts`

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| children | `React.ReactNode \| undefined` | no | — |  |
| replace | `boolean \| undefined` | no | — |  |
| value | `RuntimeRendererConfig` | yes | — |  |

## RuntimeScreen

Source: `src/RuntimeScreen.tsx:24:1`

Export paths: `src/index.ts`

| Prop | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| manifest | `AppManifest` | yes | — |  |
| registry | `ComponentRegistry \| undefined` | no | — |  |
| screen | `ScreenSpec` | yes | — |  |
| stateAdapter | `StateAdapter \| undefined` | no | — |  |
