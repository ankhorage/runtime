import { expect, it } from 'bun:test';

import type {
  RuntimeApiCapabilityExecutorOptions,
  RuntimeApiOperationTransport,
  RuntimeApiOperationTransportInput,
} from './apiCapabilities';
import { createRuntimeApiCapabilityExecutor } from './apiCapabilities';

it('exposes the API executor through the server-safe public facade', () => {
  const acceptsOptions = (_options: RuntimeApiCapabilityExecutorOptions): void => {
    void _options;
  };
  const acceptsTransport = (_transport: RuntimeApiOperationTransport): void => {
    void _transport;
  };
  const acceptsTransportInput = (_input: RuntimeApiOperationTransportInput): void => {
    void _input;
  };

  expect(createRuntimeApiCapabilityExecutor).toBeFunction();
  expect(acceptsOptions).toBeFunction();
  expect(acceptsTransport).toBeFunction();
  expect(acceptsTransportInput).toBeFunction();
});
