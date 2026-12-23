---
'@ankhorage/runtime': minor
---

Expose `runtime.eventOperation.errorCode` for a failed API operation when its error diagnostic code
exactly matches a `validationError` code declared by that operation. The generic `errorMessage` is
unchanged, and diagnostic messages and undeclared codes are never bound. `RuntimeScreen` and
`ManifestProvider` take the declarations from `manifest.infra.apis`; direct renderer and dispatch
hosts can pass `apis`. Requires `@ankhorage/contracts` 29.27.0.
