---
'@ankhorage/runtime': minor
---

Execute binding write sequences: `schedule.sequence` coalesces and serializes durable writes that
survive unmounting and route changes, and `awaitSequence` holds dependent actions until the sequence
has been saved successfully. Sequences are isolated per application instance, and
`runtime.eventOperation` reports saving, success and failure of durable writes. Direct
`dispatchRuntimeComponentEvent` callers have no application instance, so sequence bindings fail for
them; use a renderer or `createRuntimeActionRegistry`. A write whose outcome could not be
stored in state counts as failed; its state steps are applied again before the sequence writes next.
A failed sequence does not hide a later successful save of another one.
