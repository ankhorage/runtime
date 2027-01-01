---
'@ankhorage/runtime': patch
---

Apply `state.set`, `state.update` and `state.delete` before the component callback returns when their
input needs no capability execution, so controlled inputs keep typed, deleted, pasted and cleared
text instead of being reset to the previous value.
