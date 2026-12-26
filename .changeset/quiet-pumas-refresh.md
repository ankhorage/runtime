---
'@ankhorage/runtime': minor
---

Add `operationInvalidationSource` so a trusted host can make a mounted `RuntimeScreen` re-read the
screen loaders affected by named capabilities, without remounting the screen. Runtime only consumes
the source; hosts must supply the notifications. Behavior is unchanged without a source.
