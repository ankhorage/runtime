import { describe, expect, it } from 'bun:test';

import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

import type { AppManifest } from '@ankhorage/contracts';

import {
  ManifestProvider,
  useManifestContext,
  useOptionalManifestContext,
} from './ManifestContext';
import { RuntimeRendererConfigProvider, useRuntimeRendererConfig } from './RuntimeRendererConfig';

const manifest = {
  metadata: {
    category: 'developer_tools',
    name: 'React 19 fixture',
    slug: 'react-19-fixture',
    themeId: 'default',
    version: '1.0.0',
  },
  themes: {
    default: {
      id: 'default',
      name: 'Default',
      light: { harmony: 'analogous', primaryColor: '#3366ff' },
      dark: { harmony: 'analogous', primaryColor: '#6699ff' },
    },
  },
  activeThemeId: 'default',
  infra: {
    environments: {
      local: {
        deployment: { compute: { provider: 'local' }, runtime: { provider: 'minikube' } },
      },
    },
    modules: {},
  },
  navigator: { type: 'stack', routes: [] },
  screens: {},
  settings: { localization: { defaultLocale: 'en', locales: ['en'] } },
} satisfies AppManifest;

function ManifestProbe() {
  const context = useManifestContext();
  return <output>{`${context.manifest.metadata.slug}:${context.activeScreenId}`}</output>;
}

function RendererConfigProbe() {
  const config = useRuntimeRendererConfig();
  return <output>{config.disableActions ? 'disabled' : 'enabled'}</output>;
}

function OptionalManifestProbe() {
  return <output>{useOptionalManifestContext() === null ? 'absent' : 'present'}</output>;
}

describe('React 19.2 context behavior', () => {
  it('renders the manifest through React 19 context syntax and use()', () => {
    const markup = renderToStaticMarkup(
      <ManifestProvider activeScreenId="home" manifest={manifest}>
        <ManifestProbe />
      </ManifestProvider>,
    );

    expect(markup).toBe('<output>react-19-fixture:home</output>');
  });

  it('composes nested renderer configuration providers', () => {
    const markup = renderToStaticMarkup(
      <RuntimeRendererConfigProvider value={{ disableActions: true }}>
        <RuntimeRendererConfigProvider value={{ disableActions: false }}>
          <RendererConfigProbe />
        </RuntimeRendererConfigProvider>
      </RuntimeRendererConfigProvider>,
    );

    expect(markup).toBe('<output>disabled</output>');
  });

  it('keeps optional manifest reads nullable without a provider', () => {
    expect(renderToStaticMarkup(<OptionalManifestProbe />)).toBe('<output>absent</output>');
  });
});
