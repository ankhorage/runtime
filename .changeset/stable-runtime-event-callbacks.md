---
'@ankhorage/runtime': patch
---

Keep bound component callbacks stable across rerenders of the same mounted component, omit `undefined` object properties from event payloads, and dispatch `{}` for events whose component metadata declares no payload fields.
