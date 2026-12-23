---
'@ankhorage/runtime': minor
---

Execute binding write sequences: `schedule.sequence` coalesces and serializes durable writes that
survive unmounting and route changes, and `awaitSequence` holds dependent actions until the sequence
has been saved successfully.
