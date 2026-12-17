import { expect, test } from 'bun:test';

import type { ApiDefinitionRegistry } from '@ankhorage/contracts';

import {
  collectBindingCapabilityOptions,
  findBindingCapabilityOption,
  projectBindingInputFieldMetadata,
} from '../../bindings.js';

const testApis: ApiDefinitionRegistry = {
  weather: {
    id: 'weather',
    name: 'Weather',
    basePath: '/',
    origin: 'internal',
    protocol: 'rest',
    schemas: { city: { title: 'City name', type: 'string' } },
    endpoints: {
      forecast: {
        id: 'forecast',
        kind: 'rest',
        operations: {
          get: {
            id: 'get',
            protocol: 'rest',
            intent: 'read',
            request: {
              parameters: [
                { name: 'city', location: 'query', required: true, schemaRef: { id: 'city' } },
              ],
              schema: {
                type: 'object',
                required: ['units'],
                properties: { city: { type: 'integer' }, units: { type: 'string' } },
              },
            },
            response: {
              schema: {
                type: 'object',
                properties: {
                  temperature: { type: 'integer' },
                  tags: { type: 'array', items: { type: 'string' } },
                },
              },
            },
          },
        },
      },
    },
  },
};

test('projects only the host-injected capability catalog', () => {
  expect(
    collectBindingCapabilityOptions({
      apis: {},
      capabilities: [
        {
          id: 'host.alert',
          owner: '@host/runtime',
          access: ['invoke'],
          binding: { kind: 'action', bindableAs: ['target'] },
          input: {
            schema: {
              type: 'object',
              required: ['message'],
              properties: { message: { title: 'Message', type: 'string' } },
            },
          },
        },
      ],
    }),
  ).toMatchObject([
    {
      capability: { id: 'host.alert' },
      label: 'host.alert',
      apiLabel: '@host/runtime',
      inputFields: [
        { name: 'message', label: 'Message', value: { type: 'string' }, required: true },
      ],
      responsePaths: [],
    },
  ]);
});

test('projects declared API operations with deduplicated fields and response paths', () => {
  const [option] = collectBindingCapabilityOptions({ apis: testApis, capabilities: [] });

  expect(option?.capability).toMatchObject({
    id: 'api.weather.get',
    owner: '@ankhorage/runtime',
    binding: { kind: 'api', bindableAs: ['source', 'target'] },
  });
  expect(option?.label).toBe('Weather · get');
  expect(option?.apiLabel).toBe('weather · internal · rest');
  expect(option?.inputFields).toEqual([
    { name: 'city', label: 'city', value: { type: 'unknown' }, required: true },
    { name: 'units', label: 'units', value: { type: 'string' }, required: true },
  ]);
  expect(option?.responsePaths).toEqual([
    { path: '', label: 'Response', value: { type: 'object' } },
    { path: 'temperature', label: 'temperature', value: { type: 'number' } },
    { path: 'tags', label: 'tags', value: { itemType: 'string', type: 'array' } },
  ]);
});

test('sorts options by label and finds a selected capability', () => {
  const options = collectBindingCapabilityOptions({
    apis: testApis,
    capabilities: [
      {
        id: 'host.alert',
        owner: '@host/runtime',
        access: ['invoke'],
        binding: { kind: 'action', bindableAs: ['target'] },
      },
    ],
  });

  expect(options.map((option) => option.label)).toEqual(['host.alert', 'Weather · get']);
  expect(findBindingCapabilityOption(options, 'api.weather.get')?.label).toBe('Weather · get');
  expect(findBindingCapabilityOption(options, 'missing.capability')).toBeUndefined();
});

test('projects host metadata with parameter schema precedence and API-local references', () => {
  const options = collectBindingCapabilityOptions({ apis: testApis, capabilities: [] });
  const option = findBindingCapabilityOption(options, 'api.weather.get');
  if (!option) throw new Error('Expected generated API capability option');
  const before = structuredClone(option);

  const projection = projectBindingInputFieldMetadata({
    option,
    apis: testApis,
    project: ({ inputField, schema, api }) => ({
      editorLabel: schema?.title ?? inputField.label,
      schemaType: schema?.type,
      apiId: api?.id,
    }),
  });

  expect(projection.map(({ inputField }) => inputField)).toEqual([...option.inputFields]);
  expect(projection.map(({ metadata }) => metadata)).toEqual([
    { editorLabel: 'City name', schemaType: 'string', apiId: 'weather' },
    { editorLabel: 'units', schemaType: 'string', apiId: 'weather' },
  ]);
  expect(option).toEqual(before);
});

test('projects host-injected capability fields without an API context', () => {
  const [option] = collectBindingCapabilityOptions({
    apis: {},
    capabilities: [
      {
        id: 'host.alert',
        owner: '@host/runtime',
        access: ['invoke'],
        binding: { kind: 'action', bindableAs: ['target'] },
        input: { schema: { type: 'object', properties: { message: { type: 'string' } } } },
      },
    ],
  });
  if (!option) throw new Error('Expected host capability option');

  const projection = projectBindingInputFieldMetadata({
    option,
    apis: {},
    project: ({ schema, api }) => ({ schemaType: schema?.type, hasApi: api !== undefined }),
  });

  expect(projection.map(({ inputField }) => inputField)).toEqual([...option.inputFields]);
  expect(projection.map(({ metadata }) => metadata)).toEqual([
    { schemaType: 'string', hasApi: false },
  ]);
});
