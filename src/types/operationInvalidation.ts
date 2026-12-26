/*** Names the declared capabilities whose previously read results are no longer authoritative. */
export interface RuntimeOperationInvalidation {
  readonly capabilities: readonly string[];
}

/*** Trusted host boundary that announces stale operation results, already scoped to its caller. */
export interface RuntimeOperationInvalidationSource {
  /*** Registers a listener and returns the function that removes it. */
  readonly subscribe: (
    listener: (invalidation: RuntimeOperationInvalidation) => void,
  ) => () => void;
}
