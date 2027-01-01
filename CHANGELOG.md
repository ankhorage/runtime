# @ankhorage/runtime

## 6.15.10

### Patch Changes

- e97909a: Apply `state.set`, `state.update` and `state.delete` before the component callback returns when their
  input needs no capability execution, so controlled inputs keep typed, deleted, pasted and cleared
  text instead of being reset to the previous value.

## 6.15.9

### Patch Changes

- 5e45345: Update dependencies: `@ankhorage/data-sources`.

## 6.15.8

### Patch Changes

- 7c86ce2: Update dependencies: `@ankhorage/contracts`.

## 6.15.7

### Patch Changes

- 8795d23: Update dependencies: `@ankhorage/utility`.

## 6.15.6

### Patch Changes

- 61d8fdd: Update dependencies: `@ankhorage/data-sources`.

## 6.15.5

### Patch Changes

- 0c53166: Update dependencies: `@ankhorage/contracts`.

## 6.15.4

### Patch Changes

- f7ffe3c: Update dependencies: `@ankhorage/data-sources`.

## 6.15.3

### Patch Changes

- 25a08de: Update dependencies: `@ankhorage/utility`.

## 6.15.2

### Patch Changes

- 42bc5a6: Update dependencies: `@ankhorage/contracts`.

## 6.15.1

### Patch Changes

- decff72: Update dependencies: `@ankhorage/data-sources`.

## 6.15.0

### Minor Changes

- 7ccd9d1: Execute declarative federated searches from Contracts: rule-based query classification, independent
  provider capability calls, one merged and deduplicated result collection with provenance, partial
  errors, stale response suppression and per-provider continuation. Publishes the `runtime.search` and
  `runtime.search.query` capabilities.

## 6.14.7

### Patch Changes

- b67307d: Update dependencies: `@ankhorage/data-sources`.

## 6.14.6

### Patch Changes

- 143c39f: Update dependencies: `@ankhorage/contracts`, `@ankhorage/data-sources`.

## 6.14.5

### Patch Changes

- 7d3958a: Update dependencies: `@ankhorage/data-sources`.

## 6.14.4

### Patch Changes

- 98545cf: Update dependencies: `@ankhorage/contracts`.

## 6.14.3

### Patch Changes

- daee30b: Update dependencies: `@ankhorage/utility`.

## 6.14.2

### Patch Changes

- b322d56: Update dependencies: `@ankhorage/contracts`, `@ankhorage/data-sources`.

## 6.14.1

### Patch Changes

- 9a69c32: Update dependencies: `@ankhorage/data-sources`.

## 6.14.0

### Minor Changes

- fcfcc07: Resolve portable indexed array selection, removal, and field edits while preserving repeat context and state subscriptions.

## 6.13.1

### Patch Changes

- b6c4cac: Update dependencies: `@ankhorage/data-sources`.

## 6.13.0

### Minor Changes

- be684a5: Project declared outcome records through the existing failure-detail binding path.

## 6.12.1

### Patch Changes

- 7e007dc: Update dependencies: `@ankhorage/data-sources`.

## 6.12.0

### Minor Changes

- 69fce36: Add opt-in nested collection enrichment destinations while preserving source records and legacy item result keys.

## 6.11.4

### Patch Changes

- 127300a: Update dependencies: `@ankhorage/data-sources`.

## 6.11.3

### Patch Changes

- bd215d5: Update dependencies: `@ankhorage/contracts`.

## 6.11.2

### Patch Changes

- e516dac: Update dependencies: `@ankhorage/data-sources`.

## 6.11.1

### Patch Changes

- da30821: Update dependencies: `@ankhorage/data-sources`.

## 6.11.0

### Minor Changes

- 143c47d: Execute published event collection writes in order and retain truthful aggregate item outcomes.

## 6.10.3

### Patch Changes

- 664903b: Update dependencies: `@ankhorage/data-sources`.

## 6.10.2

### Patch Changes

- 036d4e7: Update dependencies: `@ankhorage/contracts`.

## 6.10.1

### Patch Changes

- 5173e23: Update dependencies: `@ankhorage/data-sources`.

## 6.10.0

### Minor Changes

- b1b0666: Expose declared API operation failure details through the Runtime event-operation binding context.

## 6.9.5

### Patch Changes

- eabbb0d: Expose declared API conflict error codes through `runtime.eventOperation`.

## 6.9.4

### Patch Changes

- 2eeb52b: Keep screen-local action result slots available without an operation invalidation source.

## 6.9.3

### Patch Changes

- 0b9f37a: Update dependencies: `@ankhorage/data-sources`.

## 6.9.2

### Patch Changes

- 5ecf2d6: Update dependencies: `@ankhorage/contracts`.

## 6.9.1

### Patch Changes

- febe5bf: Update dependencies: `@ankhorage/utility`.

## 6.9.0

### Minor Changes

- 83a50fa: Add `operationInvalidationSource` so a trusted host can make a mounted `RuntimeScreen` re-read the
  screen loaders affected by named capabilities, without remounting the screen. Runtime only consumes
  the source; hosts must supply the notifications. Behavior is unchanged without a source.

## 6.8.21

### Patch Changes

- 674ec1e: Update dependencies: `@ankhorage/data-sources`.

## 6.8.20

### Patch Changes

- b7d65c1: Update dependencies: `@ankhorage/contracts`, `@ankhorage/data-sources`.

## 6.8.19

### Patch Changes

- 2d80a1b: Update dependencies: `@ankhorage/data-sources`.
- 7abcf23: Update dependencies: `@ankhorage/flow`.

## 6.8.18

### Patch Changes

- 9bc7609: Update dependencies: `@ankhorage/flow`.

## 6.8.17

### Patch Changes

- 324f9f0: Update dependencies: `@ankhorage/flow`.

## 6.8.16

### Patch Changes

- b015476: Update dependencies: `@ankhorage/capability`.

## 6.8.15

### Patch Changes

- b89d4b6: Update dependencies: `@ankhorage/data-sources`.

## 6.8.14

### Patch Changes

- c648699: Update dependencies: `@ankhorage/contracts`.

## 6.8.13

### Patch Changes

- f745c61: Update dependencies: `@ankhorage/data-sources`.

## 6.8.12

### Patch Changes

- 023ad54: Update dependencies: `@ankhorage/contracts`.

## 6.8.11

### Patch Changes

- 5f0bf1d: Update dependencies: `@ankhorage/data-sources`.

## 6.8.10

### Patch Changes

- f56ad08: Update dependencies: `@ankhorage/contracts`, `@ankhorage/devtools`.

## 6.8.9

### Patch Changes

- 43e7d31: Update dependencies: `@ankhorage/data-sources`.

## 6.8.8

### Patch Changes

- 2f312d7: Update dependencies: `@ankhorage/data-sources`.

## 6.8.7

### Patch Changes

- 19c6b7a: Update dependencies: `@ankhorage/contracts`.

## 6.8.6

### Patch Changes

- 1bdac71: Update dependencies: `@ankhorage/data-sources`.

## 6.8.5

### Patch Changes

- 773e03f: Update dependencies: `@ankhorage/contracts`.

## 6.8.4

### Patch Changes

- d7c1a14: Update dependencies: `@ankhorage/data-sources`.

## 6.8.3

### Patch Changes

- aa14d72: Update dependencies: `@ankhorage/contracts`.

## 6.8.2

### Patch Changes

- b3c64c7: Update dependencies: `@ankhorage/data-sources`.

## 6.8.1

### Patch Changes

- 3a8019d: Update dependencies: `@ankhorage/contracts`.

## 6.8.0

### Minor Changes

- 7a82f8b: Expose `runtime.eventOperation.errorCode` for a failed API operation when its error diagnostic code
  exactly matches a `validationError` code declared by that operation. The generic `errorMessage` is
  unchanged, and diagnostic messages and undeclared codes are never bound. `RuntimeScreen` and
  `ManifestProvider` take the declarations from `manifest.infra.apis`; direct renderer and dispatch
  hosts can pass `apis`. Requires `@ankhorage/contracts` 29.27.0.

## 6.7.2

### Patch Changes

- d75c52f: Update dependencies: `@ankhorage/contracts`.

## 6.7.1

### Patch Changes

- fb39e1b: Keep bound component callbacks stable across rerenders of the same mounted component, omit `undefined` object properties from event payloads, and dispatch `{}` for events whose component metadata declares no payload fields.

## 6.7.0

### Minor Changes

- b4789f3: Execute binding write sequences: `schedule.sequence` coalesces and serializes durable writes that
  survive unmounting and route changes, and `awaitSequence` holds dependent actions until the sequence
  has been saved successfully. Sequences are isolated per application instance, and
  `runtime.eventOperation` reports saving, success and failure of durable writes. Direct
  `dispatchRuntimeComponentEvent` callers have no application instance, so sequence bindings fail for
  them; use a renderer or `createRuntimeActionRegistry`. A write whose outcome could not be
  stored in state counts as failed; its state steps are applied again before the sequence writes next.
  A failed sequence does not hide a later successful save of another one.

## 6.6.7

### Patch Changes

- 7fa4691: Update dependencies: `@ankhorage/data-sources`.

## 6.6.6

### Patch Changes

- c17d6d7: Update dependencies: `@ankhorage/contracts`.

## 6.6.5

### Patch Changes

- 9ed32ab: Update dependencies: `@ankhorage/data-sources`.

## 6.6.4

### Patch Changes

- c4b7543: Update dependencies: `@ankhorage/contracts`.

## 6.6.3

### Patch Changes

- e178c06: Update dependencies: `@ankhorage/data-sources`.

## 6.6.2

### Patch Changes

- 2dfff4e: Update dependencies: `@ankhorage/contracts`.

## 6.6.1

### Patch Changes

- 8489635: Apply collection enrichment to event invocations before their result slots are updated.

## 6.6.0

### Minor Changes

- c34f161: Execute collection item enrichment reads through screen loaders.

## 6.5.19

### Patch Changes

- 9f6ec34: Normalize supported scalar callback payloads for Runtime event bindings.

## 6.5.18

### Patch Changes

- 957424c: Update dependencies: `@ankhorage/contracts`.

## 6.5.17

### Patch Changes

- 3acd1ed: Update dependencies: `@ankhorage/data-sources`.

## 6.5.16

### Patch Changes

- 48aa628: Update dependencies: `@ankhorage/contracts`.

## 6.5.15

### Patch Changes

- 1c1cd28: Update dependencies: `@ankhorage/data-sources`.

## 6.5.14

### Patch Changes

- edfd197: Update dependencies: `@ankhorage/contracts`.

## 6.5.13

### Patch Changes

- a3704d7: Update dependencies: `@ankhorage/data-sources`.

## 6.5.12

### Patch Changes

- 6fabdd8: Update dependencies: `@ankhorage/contracts`.

## 6.5.11

### Patch Changes

- 8c74e2e: Update dependencies: `@ankhorage/contracts`.

## 6.5.10

### Patch Changes

- e544e6d: Update dependencies: `@ankhorage/data-sources`.

## 6.5.9

### Patch Changes

- 47b8529: Update dependencies: `@ankhorage/contracts`.

## 6.5.8

### Patch Changes

- 7ef26b3: Update dependencies: `@ankhorage/data-sources`.

## 6.5.7

### Patch Changes

- 6c247cb: Update dependencies: `@ankhorage/contracts`.

## 6.5.6

### Patch Changes

- 26c684c: Update dependencies: `@ankhorage/data-sources`.

## 6.5.5

### Patch Changes

- dc9f91a: Update dependencies: `@ankhorage/contracts`.

## 6.5.4

### Patch Changes

- a00c678: Update dependencies: `@ankhorage/contracts`.

## 6.5.3

### Patch Changes

- 3edd717: Update dependencies: `@ankhorage/data-sources`.

## 6.5.2

### Patch Changes

- ac4c71d: Update dependencies: `@ankhorage/contracts`.

## 6.5.1

### Patch Changes

- 0cddc1b: Update dependencies: `@ankhorage/data-sources`.
- 61f7cb2: Update dependencies: `@ankhorage/contracts`.

## 6.5.0

### Minor Changes

- efe0dad: Preserve canonical font media identity, kind, reference, and resolved platform payload for component mappings.

## 6.4.12

### Patch Changes

- 8aa6763: Update dependencies: `@ankhorage/contracts`, `@ankhorage/data-sources`.

## 6.4.11

### Patch Changes

- d0f3da2: Update dependencies: `@ankhorage/contracts`.

## 6.4.10

### Patch Changes

- 8963787: Preserve authored props when PropBinding values are unavailable.

## 6.4.9

### Patch Changes

- 200df67: Update dependencies: `@ankhorage/data-sources`.

## 6.4.8

### Patch Changes

- 1dff569: Update dependencies: `@ankhorage/contracts`.

## 6.4.7

### Patch Changes

- d4e970a: Update dependencies: `@ankhorage/data-sources`.

## 6.4.6

### Patch Changes

- f444f4f: Update dependencies: `@ankhorage/contracts`.

## 6.4.5

### Patch Changes

- 34d6143: Update dependencies: `@ankhorage/contracts`.

## 6.4.4

### Patch Changes

- 5409185: Update dependencies: `@ankhorage/data-sources`.

## 6.4.3

### Patch Changes

- a78d32f: Update dependencies: `@ankhorage/contracts`.

## 6.4.2

### Patch Changes

- 64aa29f: Update dependencies: `@ankhorage/data-sources`.

## 6.4.1

### Patch Changes

- 5def2db: Update dependencies: `@ankhorage/data-sources`.

## 6.4.0

### Minor Changes

- 0835711: Resolve the Contracts 29.9 binding extensions `filter.existence` and `project.fallbacks` in synchronous and asynchronous binding evaluation, and require `@ankhorage/contracts` ^29.9.0.
- 306e066: Resolve the Contracts 29.10 recursive binding `string` expression in synchronous and asynchronous binding evaluation, dynamic state paths and state subscriptions, and require `@ankhorage/contracts` ^29.11.0.

### Patch Changes

- 00fa3d0: Update dependencies: `@ankhorage/data-sources`.

## 6.3.5

### Patch Changes

- 61cde1e: Update dependencies: `@ankhorage/contracts`.

## 6.3.4

### Patch Changes

- cfe965c: Update dependencies: `@ankhorage/data-sources`.

## 6.3.3

### Patch Changes

- 0e1b6a9: Update dependencies: `@ankhorage/contracts`.

## 6.3.2

### Patch Changes

- 8ab524e: Update dependencies: `@ankhorage/data-sources`.
- 9ab35d4: Update dependencies: `@ankhorage/data-sources`.

## 6.3.1

### Patch Changes

- 58b377a: Update dependencies: `@ankhorage/contracts`.

## 6.3.0

### Minor Changes

- a041874: Expose the canonical binding capability metadata projection: `collectBindingCapabilityOptions`, `findBindingCapabilityOption`, and `projectBindingInputFieldMetadata` with their option and projection types, from `@ankhorage/runtime` and `@ankhorage/runtime/bindings`.

## 6.2.0

### Minor Changes

- 9f146b2: Execute the published generic slot and array-projection contracts: declared named UI slots render through `RuntimeRenderer` into the matching component props using `componentMeta`, and `project` binding expressions map array records (for example API results into select options) within the existing binding evaluation.

### Patch Changes

- b7031e2: Update dependencies: `@ankhorage/data-sources`.
- 765907f: Update dependencies: `@ankhorage/data-sources`.
- 5e5aa34: Update dependencies: `@ankhorage/data-sources`.

## 6.1.7

### Patch Changes

- 517640f: Update dependencies: `@ankhorage/contracts`.

## 6.1.6

### Patch Changes

- 709ee5f: Update dependencies: `@ankhorage/data-sources`.

## 6.1.5

### Patch Changes

- 6f863bb: Update dependencies: `@ankhorage/contracts`.

## 6.1.4

### Patch Changes

- 63557a5: Update dependencies: `@ankhorage/data-sources`, `@ankhorage/paradox`, `@ankhorage/utility`.

## 6.1.3

### Patch Changes

- 55555ac: Update dependencies: `@ankhorage/contracts`.

## 6.1.2

### Patch Changes

- 87e2870: Update dependencies: `@ankhorage/data-sources`.

## 6.1.1

### Patch Changes

- 8bb9df7: Update dependencies: `@ankhorage/contracts`.

## 6.1.0

### Minor Changes

- 2020304: Support the `string` binding value transform: finite numbers are converted to strings, strings are preserved unchanged, and unsupported values resolve to `undefined`.

## 6.0.4

### Patch Changes

- 379dd84: Update dependencies: `@ankhorage/data-sources`.

## 6.0.3

### Patch Changes

- 5b6a02b: Update dependencies: `@ankhorage/contracts`.

## 6.0.2

### Patch Changes

- 4d623e6: Update dependencies: `@ankhorage/data-sources`.

## 6.0.1

### Patch Changes

- a715de6: Update dependencies: `@ankhorage/contracts`.

## 6.0.0

### Major Changes

- 740a0a0: Remove the obsolete parallel runtime manifest descriptor types (`RuntimeManifest`, `RuntimeManifestInput`, `RuntimeManifestConfig`, `RuntimeActionDescriptor`, `RuntimeBindingDescriptor`, `RuntimeAdapterDescriptor`, and `RuntimeDiagnostic`). Use `AppManifest`, binding invocations, and the runtime capability executor instead.

## 5.10.7

### Patch Changes

- a896f30: Update dependencies: `@ankhorage/contracts`, `@ankhorage/paradox`.

## 5.10.6

### Patch Changes

- 4afc58d: Update dependencies: `@ankhorage/utility`.

## 5.10.5

### Patch Changes

- c6e763c: Update dependencies: `@ankhorage/contracts`.

## 5.10.4

### Patch Changes

- 9c33a88: Update dependencies: `@ankhorage/contracts`.

## 5.10.3

### Patch Changes

- 3e8a1ae: Update dependencies: `@types/node`, `@types/react-test-renderer`, `@types/react`, `react-dom`, `react-native-web`, `react-test-renderer`, `react`.

## 5.10.2

### Patch Changes

- bfd249e: Support React Native 0.88 while preserving support for React Native 0.86 and 0.87.

## 5.10.1

### Patch Changes

- 87a06c8: Preserve browser timer invocation context for scheduled binding events.

## 5.10.0

### Minor Changes

- e2252c0: Support declarative trailing-edge scheduling for binding invocations.

## 5.9.3

### Patch Changes

- 2478ff0: Update dependencies: `@ankhorage/contracts`.

## 5.9.2

### Patch Changes

- c394e2c: Preserve effective renderer configuration for manifest children rendered outside their original React provider ancestry.

## 5.9.1

### Patch Changes

- 775c9b6: Update dependencies: `@ankhorage/contracts`.

## 5.9.0

### Minor Changes

- 779140b: Evaluate portable conditional array-filter binding expressions in runtime resolution.

## 5.8.7

### Patch Changes

- 2c3eb0c: Update dependencies: `@ankhorage/contracts`.

## 5.8.6

### Patch Changes

- 968ff24: Update dependencies: `@ankhorage/contracts`.

## 5.8.5

### Patch Changes

- 060e297: Preserve scalar and structured component submit payloads for manifest bindings.

## 5.8.4

### Patch Changes

- d5a45f4: Update dependencies: `@ankhorage/contracts`.

## 5.8.3

### Patch Changes

- c51dba5: Preserve `openChange` boolean event payloads for Runtime state bindings.

## 5.8.2

### Patch Changes

- 5858efa: Resolve screen loader inputs from the canonical application binding context.

## 5.8.1

### Patch Changes

- 0919b41: Update dependencies: `@ankhorage/contracts`.

## 5.8.0

### Minor Changes

- 6242271: Resolve dynamic state binding paths, react to repeated-row key changes, and support `state.delete`.

### Patch Changes

- a5cae42: Resolve the renderer platform through React Native Web by default so direct ESM imports and SSR do not load React Native source syntax.

## 5.7.9

### Patch Changes

- a20a2af: Publish a browser-safe root entrypoint that uses React Native Web without changing native Runtime behavior.

## 5.7.8

### Patch Changes

- cf2c43e: Update dependencies: `@ankhorage/flow`.

## 5.7.7

### Patch Changes

- d732ea5: Preserve the renderer's state adapter during event invocation and condition resolution so state-backed event inputs resolve at dispatch time.

## 5.7.6

### Patch Changes

- 1fabfc4: Normalize searchable Select query events for authored component bindings.

## 5.7.5

### Patch Changes

- 9751fc7: Update dependencies: `@ankhorage/contracts`, `@ankhorage/flow`.

## 5.7.4

### Patch Changes

- 11e51c5: Update dependencies: `@ankhorage/contracts`.

## 5.7.3

### Patch Changes

- 2a13bae: Update dependencies: `@ankhorage/contracts`.

## 5.7.2

### Patch Changes

- 9b1f118: Add a host-injected declared API operation transport that forwards only operation identity and validated binding input.

## 5.7.1

### Patch Changes

- 3dc1966: Update dependencies: `@ankhorage/contracts`.

## 5.7.0

### Minor Changes

- d12fb00: Add the host-backed ClipboardWriterProvider, useClipboardWriter, and rejection-safe writeClipboardTextAsync boundary for plain-text clipboard writes.

## 5.6.4

### Patch Changes

- 4aa1a26: Expose a server-safe API capability executor subpath for trusted hosts.

## 5.6.3

### Patch Changes

- 4ebaa37: Update dependencies: `@ankhorage/data-sources`.

## 5.6.2

### Patch Changes

- d9d10c5: Update dependencies: `@ankhorage/contracts`.

## 5.6.1

### Patch Changes

- 478593c: Update dependencies: `@ankhorage/utility`.

## 5.6.0

### Minor Changes

- 05d7cb7: Expose generic structured result-slot projection with reactive, credential-safe operation state for generated UI.

## 5.5.12

### Patch Changes

- 6dfb0a9: Update dependencies: `@ankhorage/contracts`.

## 5.5.11

### Patch Changes

- 4cef8e2: Expose host-materialized readable capability values and evaluate closed lookup expressions in renderer bindings.
- 0e77808: Update dependencies: `@ankhorage/data-sources`.
- d9520ab: Update dependencies: `@ankhorage/contracts`.
- 265bd89: Update dependencies: `@ankhorage/contracts`.
- 60fdaaa: Require Runtime API capability execution to cross an injected host boundary and redact credential-bearing adapter failures.

## 5.5.10

### Patch Changes

- b56187a: Update dependencies: `@ankhorage/data-sources`.

## 5.5.9

### Patch Changes

- 1399cfc: Update dependencies: `@ankhorage/contracts`.

## 5.5.8

### Patch Changes

- 85038ae: Update dependencies: `@ankhorage/data-sources`.

## 5.5.7

### Patch Changes

- 0021f9a: Update dependencies: `@ankhorage/contracts`.

## 5.5.6

### Patch Changes

- 3c8c72b: Update dependencies: `@ankhorage/data-sources`.

## 5.5.5

### Patch Changes

- e645a66: Update dependencies: `@ankhorage/contracts`.

## 5.5.4

### Patch Changes

- 716e10d: Update dependencies: `@ankhorage/flow`.

## 5.5.3

### Patch Changes

- 2b7bfe5: Update dependencies: `@ankhorage/flow`.

## 5.5.2

### Patch Changes

- d1cc3dd: Update dependencies: `@ankhorage/flow`.

## 5.5.1

### Patch Changes

- c956326: Update dependencies: `@ankhorage/flow`.

## 5.5.0

### Minor Changes

- 927d4b2: Add generated-app Flow start, status, cancellation, approval, and event actions through an injected remote Runtime port.

## 5.4.9

### Patch Changes

- 5326767: Update dependencies: `@ankhorage/data-sources`.

## 5.4.8

### Patch Changes

- ae577a6: Update dependencies: `@ankhorage/data-sources`.

## 5.4.7

### Patch Changes

- 3673494: Emit Node-compatible ESM specifiers from Runtime's public capability entrypoint.

## 5.4.6

### Patch Changes

- dae1faa: Update dependencies: `@ankhorage/data-sources`.

## 5.4.5

### Patch Changes

- b950b2b: Update dependencies: `@ankhorage/capability`, `@ankhorage/utility`.

## 5.4.4

### Patch Changes

- 6b8d247: Add canonical repository metadata for runtime discovery and validation.

## 5.4.3

### Patch Changes

- e4f6c05: Update dependencies: `@ankhorage/contracts`.

## 5.4.2

### Patch Changes

- d0a8625: Update dependencies: `@ankhorage/contracts`.

## 5.4.1

### Patch Changes

- c78ddc8: Emit browser-consumable JavaScript without raw JSX in published artifacts.

## 5.4.0

### Minor Changes

- 83b83c2: Expose a platform-neutral authoring overlay adapter for component identity, selection, bounds, gesture arbitration, and edit-mode action suppression.

## 5.3.10

### Patch Changes

- bcacda0: Update dependencies: `@ankhorage/data-sources`.

## 5.3.9

### Patch Changes

- b571ba5: Update dependencies: `@ankhorage/contracts`.

## 5.3.8

### Patch Changes

- 5cec7de: Update dependencies: `@ankhorage/data-sources`.

## 5.3.7

### Patch Changes

- 8ca55d5: Update dependencies: `@ankhorage/contracts`.

## 5.3.6

### Patch Changes

- 6324583: Update dependencies: `@ankhorage/data-sources`.

## 5.3.5

### Patch Changes

- 99a2a57: Update dependencies: `@ankhorage/contracts`.

## 5.3.4

### Patch Changes

- 42701bc: Update dependencies: `@ankhorage/data-sources`.

## 5.3.3

### Patch Changes

- 044c5e2: Update dependencies: `@ankhorage/contracts`.

## 5.3.2

### Patch Changes

- 4f0c2f2: Update dependencies: `@ankhorage/data-sources`.

## 5.3.1

### Patch Changes

- ffd9c34: Update dependencies: `@ankhorage/contracts`.

## 5.3.0

### Minor Changes

- df0857c: Execute the portable `number` binding transform as a finite numeric value.

## 5.2.6

### Patch Changes

- ef72037: Update dependencies: `@ankhorage/data-sources`.

## 5.2.5

### Patch Changes

- c48b27d: Update dependencies: `@ankhorage/contracts`.

## 5.2.4

### Patch Changes

- a4121c5: Update dependencies: `@ankhorage/data-sources`.

## 5.2.3

### Patch Changes

- c7a6641: Update dependencies: `@ankhorage/contracts`.

## 5.2.2

### Patch Changes

- fc648cf: Update dependencies: `@ankhorage/contracts`, `@ankhorage/data-sources`.

## 5.2.1

### Patch Changes

- ef9d84f: Update dependencies: `@ankhorage/contracts`, `@ankhorage/data-sources`.

## 5.2.0

### Minor Changes

- f378dec: Support serializable atomic state append updates and length binding transforms.

## 5.1.3

### Patch Changes

- 8d799e6: Prefer configured API capability executors so generated hosts provide their injected fetch implementation.

## 5.1.2

### Patch Changes

- 948a889: Update dependencies: `@ankhorage/data-sources`.

## 5.1.1

### Patch Changes

- f89a595: Update dependencies: `@ankhorage/contracts`.

## 5.1.0

### Minor Changes

- 37c56b0: Add the canonical `state.set` binding capability with shared in-memory state ownership and reactive state-backed presentation bindings.

## 5.0.7

### Patch Changes

- 2faf537: Update dependencies: `@ankhorage/utility`.

## 5.0.6

### Patch Changes

- 4af92e9: Update dependencies: `@ankhorage/data-sources`.

## 5.0.5

### Patch Changes

- dfca86c: Update dependencies: `@ankhorage/contracts`.

## 5.0.4

### Patch Changes

- f554c0f: Update dependencies: `@ankhorage/utility`.

## 5.0.3

### Patch Changes

- 2663fd9: Update dependencies: `@ankhorage/capability`.

## 5.0.2

### Patch Changes

- f638709: Update dependencies: `@ankhorage/data-sources`.

## 5.0.1

### Patch Changes

- d1d95d1: Declare `@ankhorage/capability` as a runtime dependency so packed catalog verification resolves from the installed package boundary.

## 5.0.0

### Major Changes

- cadf2f1: Migrate runtime bindings to Contracts 26 capability expressions, invocations, and result slots.

## 4.1.2

### Patch Changes

- e51bcd5: Update dependencies: `@ankhorage/contracts`.

## 4.1.1

### Patch Changes

- 9ba3154: Update dependencies: `@ankhorage/contracts`, `@ankhorage/paradox`.

## 4.1.0

### Minor Changes

- 6a3492d: Publish schema-backed `runtime.eventOperation` and scoped `runtime.repeat.item` context capabilities, and migrate Runtime capability mechanics to the released standalone toolkit.

## 4.0.7

### Patch Changes

- ad18e9d: Update dependencies: `@ankhorage/data-sources`.
- 70b77d4: Update dependencies: `@ankhorage/data-sources`.

## 4.0.6

### Patch Changes

- 89d2e9d: Update dependencies: `@ankhorage/contracts`.

## 4.0.5

### Patch Changes

- c24aff4: Update dependencies: `@ankhorage/data-sources`.

## 4.0.4

### Patch Changes

- f4befaa: Update dependencies: `@ankhorage/contracts`.

## 4.0.3

### Patch Changes

- 98fc815: Mark the renderer root export as React Native/browser-specific so standalone release verification continues to smoke-test only the headless Runtime entrypoints under Node/Bun.

## 4.0.2

### Patch Changes

- 277c55a: Adopt Contracts 24 capability binding semantics and publish canonical Runtime capability descriptors in package metadata.
- 277c55a: Update dependencies: `@ankhorage/contracts`, `@ankhorage/data-sources`.

## 4.0.1

### Patch Changes

- 0b947f3: Update dependencies: `@ankhorage/data-sources`.

## 4.0.0

### Major Changes

- 254b3d3: Adopt the canonical Contracts capability descriptor, publish the Runtime CAPABILITIES catalog,
  remove the Runtime-specific capability type and constants, and require namespaced capability ids
  for runtime action dispatch.

## 3.0.68

### Patch Changes

- 8f4ddee: Update dependencies: `@ankhorage/data-sources`.

## 3.0.67

### Patch Changes

- de6d287: Update dependencies: `@ankhorage/contracts`.

## 3.0.66

### Patch Changes

- a995e97: Update dependencies: `@ankhorage/data-sources`.

## 3.0.65

### Patch Changes

- 690abf7: Update dependencies: `@ankhorage/contracts`.

## 3.0.64

### Patch Changes

- c0f8822: Update dependencies: `@ankhorage/utility`.

## 3.0.63

### Patch Changes

- d0f314f: Update dependencies: `@ankhorage/data-sources`.

## 3.0.62

### Patch Changes

- 164d69f: Update dependencies: `@ankhorage/contracts`, `@ankhorage/data-sources`, `@ankhorage/paradox`, `@ankhorage/utility`.

## 3.0.61

### Patch Changes

- fe9b06d: Update dependencies: `@ankhorage/contracts`.

## 3.0.60

### Patch Changes

- e564e96: Update dependencies: `@ankhorage/utility`.

## 3.0.59

### Patch Changes

- 42ea1a8: Update dependencies: `@ankhorage/data-sources`.

## 3.0.58

### Patch Changes

- 7150dbb: Update dependencies: `@ankhorage/contracts`.

## 3.0.57

### Patch Changes

- 768000d: Update dependencies: `@ankhorage/contracts`, `@ankhorage/data-sources`, `@ankhorage/utility`.

## 3.0.56

### Patch Changes

- 2670e46: Update Renovate-managed workflows.

## 3.0.55

### Patch Changes

- 6cea836: Update dependencies: `@ankhorage/contracts`, `@ankhorage/data-sources`, `@ankhorage/paradox`, `@ankhorage/utility`.

## 3.0.54

### Patch Changes

- 1693927: Update Renovate-managed workflows.
- f205802: Update dependencies: `@ankhorage/devtools`.

## 3.0.53

### Patch Changes

- ddacd35: Update Renovate-managed workflows.

## 3.0.52

### Patch Changes

- 814590a: Update dependencies: `@ankhorage/devtools`.
- d9d382e: Update dependencies: `@ankhorage/contracts`, `@ankhorage/data-sources`, `@ankhorage/utility`.

## 3.0.51

### Patch Changes

- e2eacad: Update dependencies: `@ankhorage/contracts`, `@ankhorage/data-sources`, `@ankhorage/utility`.

## 3.0.50

### Patch Changes

- e1c2097: Update Renovate-managed workflows.

## 3.0.49

### Patch Changes

- d5b5773: Update Renovate-managed workflows.
- c44f8f7: Update dependencies: `@ankhorage/devtools`.
- 08efb58: Update dependencies: `@ankhorage/contracts`, `@ankhorage/data-sources`, `@ankhorage/utility`.

## 3.0.48

### Patch Changes

- 933800b: Update dependencies: `@ankhorage/contracts`, `@ankhorage/data-sources`, `@ankhorage/utility`.

## 3.0.47

### Patch Changes

- 3748850: Update Renovate-managed workflows.

## 3.0.46

### Patch Changes

- 46c4d58: Update dependencies: `@ankhorage/devtools`.

## 3.0.45

### Patch Changes

- 9512004: Update dependencies: `@ankhorage/contracts`, `@ankhorage/data-sources`, `@ankhorage/utility`.

## 3.0.44

### Patch Changes

- 67c4c2c: Update Renovate-managed workflows.
- 3068eeb: Update dependencies: `@ankhorage/devtools`.

## 3.0.43

### Patch Changes

- 80ae8ea: Update dependencies: `@ankhorage/devtools`.
- 2588a74: Update Renovate-managed workflows.
- 523a63e: Update dependencies: `@ankhorage/utility`.

## 3.0.42

### Patch Changes

- 450fe1b: Update Renovate-managed workflows.

## 3.0.41

### Patch Changes

- ae93d0b: Update dependencies: `@ankhorage/contracts`, `@ankhorage/data-sources`, `@ankhorage/utility`.

## 3.0.40

### Patch Changes

- 3944139: Update dependencies: `@ankhorage/devtools`.

## 3.0.39

### Patch Changes

- d254749: Update dependencies: `@ankhorage/contracts`, `@ankhorage/utility`.
- 1eafb68: Update Renovate-managed workflows.
- 6539f40: Update dependencies: `@ankhorage/devtools`.

## 3.0.38

### Patch Changes

- 42840be: Update dependencies: `@ankhorage/devtools`.

## 3.0.37

### Patch Changes

- 9a94ab7: Update dependencies: `@ankhorage/contracts`, `@ankhorage/paradox`, `@ankhorage/utility`.

## 3.0.36

### Patch Changes

- ebc2e43: Update Renovate-managed workflows.

## 3.0.35

### Patch Changes

- bda51d6: Update dependencies: `@ankhorage/devtools`.

## 3.0.34

### Patch Changes

- f4bf2ed: Update Renovate-managed workflows.

## 3.0.33

### Patch Changes

- e8da730: Update dependencies: `@ankhorage/contracts`, `@ankhorage/utility`.

## 3.0.32

### Patch Changes

- 124c721: Update Renovate-managed workflows.
- 29ab061: Update dependencies: `@ankhorage/devtools`.

## 3.0.31

### Patch Changes

- cfd05f9: Update Ankhorage dependencies: `@ankhorage/paradox`, `@ankhorage/utility`.
- 67e354b: Update Ankhorage dependencies: `@ankhorage/contracts`.
- 4386342: Update Renovate-managed workflows.
- afbd2b5: Update dependencies: `@ankhorage/devtools`.
- fa8e46b: Update dependencies: `@ankhorage/contracts`.
- fdaab54: Update dependencies: `@ankhorage/devtools`.
- b26c78b: Update dependencies: `@ankhorage/contracts`, `@ankhorage/utility`.
- 950103f: Update Renovate-managed workflows.
- 1392aa0: Update dependencies: `@ankhorage/devtools`.
- bbd20cc: Update dependencies: `@ankhorage/contracts`.
- 5608695: Update Renovate-managed workflows.
- 5556245: Update dependencies: `@ankhorage/devtools`.
- 8f9e20a: Update dependencies: `@ankhorage/utility`.
- 04ca413: Update Renovate-managed workflows.
- 3c2678f: Update dependencies: `@ankhorage/devtools`.
- 76c2df7: Update dependencies: `@ankhorage/contracts`, `@ankhorage/utility`.
- bd64803: Update Renovate-managed workflows.
- 5344ca3: Update dependencies: `@ankhorage/devtools`.
- bcf76cf: Update dependencies: `@ankhorage/contracts`, `@ankhorage/utility`.
- 7aa05dd: Update Renovate-managed workflows.
- d6d0242: Update dependencies: `@ankhorage/contracts`, `@ankhorage/utility`.
- 56cfbe9: Update dependencies: `@ankhorage/devtools`.
- 416e35e: Update dependencies: `@ankhorage/contracts`, `@ankhorage/utility`.
- 90cc78c: Update Renovate-managed workflows.
- 0e2a4d9: Update dependencies: `@ankhorage/devtools`.
- 89c3f4b: Update dependencies: `@ankhorage/contracts`, `@ankhorage/utility`.
- 71d35bb: Update Renovate-managed workflows.
- 8f9f187: Update dependencies: `@ankhorage/devtools`.
- 58db601: Update dependencies: `@ankhorage/contracts`, `@ankhorage/utility`.
- 6d43251: Update Renovate-managed workflows.
- 41ea173: Update dependencies: `@ankhorage/devtools`.
- d980a48: Update dependencies: `@ankhorage/contracts`, `@ankhorage/utility`.
- d8e55a0: Update dependencies: `@ankhorage/contracts`.
- 53f0720: Update Renovate-managed workflows.
- 25f69a1: Update dependencies: `@ankhorage/devtools`.
- fa658f0: Update dependencies: `@ankhorage/contracts`, `@ankhorage/utility`.
- 7c97d43: Update Renovate-managed workflows.
- 4c6e64e: Update dependencies: `@ankhorage/contracts`, `@ankhorage/utility`.
- a629dc1: Update Renovate-managed workflows.
- 31c1fd7: Update dependencies: `@ankhorage/contracts`, `@ankhorage/utility`.
- 371b07f: Update Renovate-managed workflows.
- 04925d2: Update dependencies: `@ankhorage/contracts`.
- d323fc7: Update dependencies: `@ankhorage/contracts`.
- 126e67f: Update Renovate-managed workflows.
- b8f2c92: Update dependencies: `@ankhorage/devtools`.
- 6a3bdc2: Update dependencies: `@ankhorage/devtools`.
- c8423d3: Update dependencies: `@ankhorage/contracts`, `@ankhorage/utility`.
- 5e0b716: Update Renovate-managed workflows.
- 94afed7: Update dependencies: `@ankhorage/contracts`, `@ankhorage/utility`.
- 16366a1: Update Renovate-managed workflows.
- a6d63a2: Update dependencies: `@ankhorage/devtools`.
- c0b9176: Update dependencies: `@ankhorage/contracts`, `@ankhorage/paradox`, `@ankhorage/utility`.
- 4d7cbc1: Update Renovate-managed workflows.
- 4e50e59: Update dependencies: `@ankhorage/contracts`, `@ankhorage/paradox`, `@ankhorage/utility`.
- eb61e41: Update Renovate-managed workflows.
- c401e5b: Update dependencies: `@ankhorage/devtools`.
- 8d8202f: Update Renovate-managed workflows.
- 8f8d3e9: Update dependencies: `@ankhorage/devtools`.
- 60bcf84: Update Renovate-managed workflows.
- bf1bc8f: Update dependencies: `@ankhorage/devtools`.
- db34694: Update Renovate-managed workflows.
- d7322b0: Update Renovate-managed workflows.
- a0d2927: Update Renovate-managed workflows.
- 8ea654d: Update dependencies: `@ankhorage/devtools`.
- 73c65ff: Update dependencies: `@types/node`.
- 9f13fe7: Update dependencies: `@ankhorage/contracts`, `@ankhorage/paradox`, `@ankhorage/utility`.
- b99d0d5: Update Renovate-managed workflows.
- a48cf5c: Update dependencies: `@ankhorage/devtools`.
- d87b6bd: Update Renovate-managed workflows.
- d18a70e: Update dependencies: `@ankhorage/devtools`.
- 9ca2c2f: Update Renovate-managed workflows.
- 309f712: Update dependencies: `@ankhorage/contracts`, `@ankhorage/paradox`, `@ankhorage/utility`.
- 9ade108: Update Renovate-managed workflows.
- 01b5e70: Update dependencies: `@ankhorage/devtools`.
- 87b362e: Update Renovate-managed workflows.
- ff2714f: Update Renovate-managed workflows.
- 1ddbaac: Update dependencies: `@ankhorage/devtools`.
- f7ae96e: Update dependencies: `@ankhorage/contracts`, `@ankhorage/paradox`, `@ankhorage/utility`.
- 57b1a33: Update Renovate-managed workflows.
- 5694723: Update dependencies: `@ankhorage/devtools`.
- dd61f4f: Update dependencies: `@ankhorage/devtools`.
- 8f84879: Update Renovate-managed workflows.
- f8b86ff: Update dependencies: `@ankhorage/devtools`.
- 43d728c: Update Renovate-managed workflows.
- e6100c3: Update dependencies: `@ankhorage/devtools`.
- 4c579b7: Update Renovate-managed workflows.
- 59cf1a1: Update dependencies: `@ankhorage/contracts`, `@ankhorage/paradox`, `@ankhorage/utility`.
- e187ed0: Update Renovate-managed workflows.
- 1bafe1b: Update dependencies: `@ankhorage/devtools`.
- f655135: Update Renovate-managed workflows.
- e3792c8: Update dependencies: `@ankhorage/devtools`.
- 6bba98e: Update Renovate-managed workflows.
- 717f848: Update dependencies: `@ankhorage/contracts`, `@ankhorage/utility`.
- e364b1d: Update Renovate-managed workflows.
- aa912db: Update dependencies: `@ankhorage/devtools`.
- cdb4bcf: Update dependencies: `@ankhorage/contracts`.
- eb6a332: Update Renovate-managed workflows.
- 6ad1a25: Update dependencies: `@ankhorage/contracts`.
- ab0f0d9: Update Renovate-managed workflows.
- e919642: Update dependencies: `@ankhorage/devtools`.
- 0cdc7df: Update dependencies: `@ankhorage/contracts`, `@ankhorage/utility`.
- eae008e: Update Renovate-managed workflows.
- 18db6b5: Update dependencies: `@ankhorage/devtools`.
- c7ecdeb: Update dependencies: `@ankhorage/contracts`, `@ankhorage/paradox`, `@ankhorage/utility`.
- 21bdf75: Update dependencies: `@ankhorage/utility`.
- 01993db: Update Renovate-managed workflows.
- 07a9916: Update dependencies: `@ankhorage/devtools`.
- 029fede: Update dependencies: `@ankhorage/contracts`.
- 4bb37c4: Update Renovate-managed workflows.
- 1ba0a2b: Update dependencies: `@ankhorage/devtools`.
- 0c14edc: Update dependencies: `@ankhorage/utility`.
- b540afe: Restore Runtime's non-native peer compatibility so current and immediately previous React and React
  Native minor lines remain valid consumers while development stays on the newest validated versions.

## 3.0.30

### Patch Changes

- a6687ce: Update dependencies from Renovate pull request #153.

## 3.0.29

### Patch Changes

- 5aa1230: Update dependencies from Renovate pull request #154.

## 3.0.28

### Patch Changes

- 3b37e00: Update dependencies from Renovate pull request #152.

## 3.0.27

### Patch Changes

- 1f5fcc0: Update dependencies from Renovate pull request #177.

## 3.0.26

### Patch Changes

- 919f8d0: Update dependencies from Renovate pull request #176.

## 3.0.25

### Patch Changes

- 8ac1653: Update Ankhorage dependencies: `@ankhorage/contracts`.

## 3.0.24

### Patch Changes

- ccbb2e3: Update Ankhorage dependencies: `@ankhorage/utility`.

## 3.0.23

### Patch Changes

- c076d63: Update Ankhorage dependencies: `@ankhorage/data-sources`.

## 3.0.22

### Patch Changes

- f1645ce: Update Ankhorage dependencies: `@ankhorage/contracts`.

## 3.0.21

### Patch Changes

- f273392: Update Ankhorage dependencies: `@ankhorage/utility`.

## 3.0.20

### Patch Changes

- ff0ef50: Update Ankhorage dependencies: `@ankhorage/data-sources`.

## 3.0.19

### Patch Changes

- f496a06: Update Ankhorage dependencies: `@ankhorage/contracts`.

## 3.0.18

### Patch Changes

- 2bc085c: Update Ankhorage dependencies: `@ankhorage/data-sources`.

## 3.0.17

### Patch Changes

- 58d0a5c: Update Ankhorage dependencies: `@ankhorage/contracts`.

## 3.0.16

### Patch Changes

- ce1b070: Update Ankhorage dependencies: `@ankhorage/utility`.

## 3.0.15

### Patch Changes

- 4395b6b: Update Ankhorage dependencies: `@ankhorage/data-sources`.

## 3.0.14

### Patch Changes

- 35c1cef: Update Ankhorage dependencies: `@ankhorage/contracts`.

## 3.0.13

### Patch Changes

- 50b73dd: Update Ankhorage dependencies: `@ankhorage/data-sources`.

## 3.0.12

### Patch Changes

- 1a213d9: Update Ankhorage dependencies: `@ankhorage/contracts`.

## 3.0.11

### Patch Changes

- 0da2975: Update Ankhorage dependencies: `@ankhorage/contracts`, `@ankhorage/data-sources`.

## 3.0.10

### Patch Changes

- 178d833: Update Ankhorage dependencies: `@ankhorage/data-sources`.

## 3.0.9

### Patch Changes

- c93a595: Update Ankhorage dependencies: `@ankhorage/contracts`.

## 3.0.8

### Patch Changes

- 3913463: Update Ankhorage dependencies: `@ankhorage/data-sources`.

## 3.0.7

### Patch Changes

- 0f7cc03: Update Ankhorage dependencies: `@ankhorage/contracts`.

## 3.0.6

### Patch Changes

- 2a56907: Update Ankhorage dependencies: `@ankhorage/data-sources`.

## 3.0.5

### Patch Changes

- 3024269: Update Ankhorage dependencies: `@ankhorage/contracts`, `@ankhorage/data-sources`.

## 3.0.4

### Patch Changes

- b43d97f: Update Ankhorage dependencies: `@ankhorage/contracts`, `@ankhorage/data-sources`.

## 3.0.3

### Patch Changes

- 563e6ee: Update Ankhorage dependencies: `@ankhorage/contracts`, `@ankhorage/utility`.

## 3.0.2

### Patch Changes

- 7a66833: Update Ankhorage dependencies: `@ankhorage/contracts`, `@ankhorage/data-sources`, `@ankhorage/paradox`.

## 3.0.1

### Patch Changes

- d457531: Update Ankhorage dependencies: `@ankhorage/utility`.

## 3.0.0

### Major Changes

- 9327617: Consume the canonical Contracts 22 API registry shape and remove ordered API-list semantics from Runtime.

## 2.3.1

### Patch Changes

- fde07ae: Use package metadata as the default Paradox documentation title and description.

## 2.3.0

### Minor Changes

- e3a9e9f: Expose bindable lifecycle state for component-triggered API operations and prevent concurrent duplicate dispatches.

## 2.2.10

### Patch Changes

- 17683bf: Preserve normalized record payloads for component-owned events such as upload requests, sorting, and sheet index changes when resolving manifest action bindings.

## 2.2.9

### Patch Changes

- bc3b227: Update Ankhorage dependencies: `@ankhorage/data-sources`.
- 782dbf2: Update Ankhorage dependencies: `@ankhorage/contracts`.

## 2.2.8

### Patch Changes

- bceca60: Update Ankhorage dependencies: `@ankhorage/contracts`.

## 2.2.7

### Patch Changes

- d2fe5c9: Update Ankhorage dependencies: `@ankhorage/contracts`, `@ankhorage/data-sources`.

## 2.2.6

### Patch Changes

- d7b77c1: Preserve Image media references through node prop resolution so the shared media resolver can load bundled and remote image assets.

## 2.2.5

### Patch Changes

- c08fb2b: Update Ankhorage dependencies: `@ankhorage/contracts`.

## 2.2.4

### Patch Changes

- bc482bc: Update Ankhorage dependencies: `@ankhorage/contracts`.

## 2.2.3

### Patch Changes

- 307e6c8: Update Ankhorage dependencies: `@ankhorage/data-sources`.

## 2.2.2

### Patch Changes

- 189230c: Update Ankhorage dependencies: `@ankhorage/contracts`, `@ankhorage/paradox`.

## 2.2.1

### Patch Changes

- c3567e9: Support the React Native 0.86 patch line as a peer while validating the package against the canonical React Native 0.86.3 application baseline.

## 2.2.0

### Minor Changes

- 47c80a1: Move Runtime to the React 19.2.3, React Native 0.86.2, React Native Web 0.21, and TypeScript 6 consumer baseline while preserving its Expo-unaware renderer, event, binding, and package contracts.

## 2.1.0

### Minor Changes

- 02c1389: Expose canonical API and binding execution through the package-neutral `@ankhorage/runtime/bindings` entrypoint so headless consumers do not load React Native renderer modules.

## 2.0.0

### Major Changes

- be91179: Resolve operation bindings through canonical `infra.apis[]` API identities, delegate API execution to `@ankhorage/data-sources`, and remove the API-to-database operation shortcut while preserving explicit database actions separately.

## 1.1.0

### Minor Changes

- e898519: Resolve canonical `{ mediaId }` component-property references through the app media registry. External URLs resolve immediately, while storage and bundled assets use a provider-neutral host resolver with cached async resolution and safe unresolved fallbacks.

## 1.0.0

### Major Changes

- 3e09665: Consume the canonical Contracts 4 and Data Sources 1 API taxonomy, remove the obsolete `manifest.data.apis` seed-loader surface, and execute database-backed generated API operations through their referenced runtime database adapters.

## 0.3.0

### Minor Changes

- 290ca3a: Remove Runtime-owned concrete and app-extension component registry exports so hosts inject all component registries explicitly.

## 0.2.4

### Patch Changes

- 81fe6a0: Remove Runtime-owned ZORA component registry exports and require hosts to inject concrete component registries.

## 0.2.3

### Patch Changes

- 053bfe1: update ZORA

## 0.2.2

### Patch Changes

- c1315d1: Update package command metadata.

## 0.2.1

### Patch Changes

- 21fd6e9: Consume and re-export shared runtime callback contracts from `@ankhorage/contracts/runtime`.

## 0.2.0

### Minor Changes

- ae57bd5: Expand `@ankhorage/runtime` from bootstrap contracts into the extracted generic
  runtime package. The package now owns the shared renderer, bindings, action
  registry, screen loaders, and state-adapter helpers while keeping framework
  integration injected through `executeAction` instead of importing `expo-router`
  or Zora hooks directly.

## 0.1.1

### Patch Changes

- 0813996: Trigger release

## 0.1.0

### Minor Changes

- a13f394: Bootstrap the standalone platform-neutral runtime package.

## 0.0.0

- Bootstrap package placeholder.
