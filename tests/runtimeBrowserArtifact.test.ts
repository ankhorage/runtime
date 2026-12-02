import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { describe, expect, it } from 'bun:test';

function listJavaScriptArtifactPaths(directoryPath: string): string[] {
  return readdirSync(directoryPath, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(directoryPath, entry.name);
    if (entry.isDirectory()) {
      return listJavaScriptArtifactPaths(entryPath);
    }

    return entry.name.endsWith('.js') ? [entryPath] : [];
  });
}

function listEntrypointModulePaths(entrypointPath: string): string[] {
  const visited = new Set<string>();

  const visit = (modulePath: string): string[] => {
    if (visited.has(modulePath)) {
      return [];
    }

    visited.add(modulePath);
    const source = readFileSync(modulePath, 'utf8');
    const dependencyPaths = Array.from(
      source.matchAll(/(?:from|export\s+\*)\s+['"](\.[^'"]+)['"]/gu),
    ).flatMap((match) => {
      const [, specifier] = match;
      return specifier === undefined ? [] : [path.resolve(path.dirname(modulePath), specifier)];
    });

    return [modulePath, ...dependencyPaths.flatMap(visit)];
  };

  return visit(entrypointPath);
}

describe('browser-consumable runtime artifacts', () => {
  it('resolves the public capabilities entrypoint with native Node ESM', () => {
    const nodeExecutablePath = Bun.which('node');

    if (nodeExecutablePath === null)
      throw new Error('Node is required to resolve published ESM artifacts.');

    const capabilityEntrypoint = pathToFileURL(
      path.join(import.meta.dir, '..', 'dist', 'capabilities', 'index.js'),
    ).href;
    const resolution = spawnSync(
      nodeExecutablePath,
      ['--input-type=module', '--eval', 'await import(process.argv[1])', capabilityEntrypoint],
      { encoding: 'utf8' },
    );

    expect(resolution.status, resolution.stderr).toBe(0);
  });

  it('emits JavaScript that Node can parse without a JSX transform', () => {
    const artifactPaths = listJavaScriptArtifactPaths(path.join(import.meta.dir, '..', 'dist'));
    const nodeExecutablePath = Bun.which('node');

    expect(artifactPaths.length).toBeGreaterThan(0);
    if (nodeExecutablePath === null)
      throw new Error('Node is required to parse published artifacts.');

    for (const artifactPath of artifactPaths) {
      const syntaxCheck = spawnSync(nodeExecutablePath, ['--check', artifactPath], {
        encoding: 'utf8',
      });

      expect(syntaxCheck.status, `${artifactPath}\n${syntaxCheck.stderr}`).toBe(0);
    }
  });
});

describe('browser Runtime platform boundary', () => {
  it('keeps the browser entrypoint on the shared Runtime boundary without native React Native', () => {
    const packageDirectory = path.join(import.meta.dir, '..');
    const packageManifest = JSON.parse(
      readFileSync(path.join(packageDirectory, 'package.json'), 'utf8'),
    ) as {
      readonly imports?: {
        readonly '#runtime-renderer-platform'?: {
          readonly browser?: string;
        };
      };
    };
    const browserPlatformModule = packageManifest.imports?.['#runtime-renderer-platform']?.browser;

    expect(browserPlatformModule).toBe('./dist/RuntimeRendererPlatform.browser.js');
    if (browserPlatformModule === undefined) {
      throw new Error('The browser export is required for browser consumer verification.');
    }

    const browserModulePaths = listEntrypointModulePaths(
      path.join(packageDirectory, 'dist', 'index.js'),
    );
    const browserSources = browserModulePaths.map((modulePath) => readFileSync(modulePath, 'utf8'));
    const browserPlatformSource = readFileSync(
      path.join(packageDirectory, browserPlatformModule),
      'utf8',
    );

    expect(browserSources.some((source) => source.includes('#runtime-renderer-platform'))).toBe(
      true,
    );
    expect(browserPlatformSource).toContain("from 'react-native-web'");
  });
});
