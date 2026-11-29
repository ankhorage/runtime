/*** Exposes trusted-host API capability execution without loading Runtime renderer dependencies. */
export type {
  RuntimeApiCapabilityExecutorOptions,
  RuntimeApiOperationTransport,
  RuntimeApiOperationTransportInput,
} from './runtimeApiCapabilities.js';
export { createRuntimeApiCapabilityExecutor } from './runtimeApiCapabilities.js';
