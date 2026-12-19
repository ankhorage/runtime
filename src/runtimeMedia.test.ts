import { describe, expect, it } from 'bun:test';

import type { MediaAsset } from '@ankhorage/contracts';

import {
  collectRuntimeMediaReferenceIds,
  createRuntimeMediaComponentResolutionMap,
  createRuntimeMediaResolutionCache,
  createSyncRuntimeMediaResolutionMap,
  replaceRuntimeMediaComponentReferences,
  replaceRuntimeMediaReferences,
  resolveRuntimeMediaAsset,
} from './runtimeMedia';

const remoteImage: MediaAsset = {
  id: 'hero',
  name: 'Hero',
  kind: 'image',
  source: { kind: 'url', url: 'https://example.test/hero.png' },
};

const storedImage: MediaAsset = {
  id: 'stored',
  name: 'Stored',
  kind: 'image',
  source: { bucket: 'media', kind: 'storage', path: 'hero.png', storageId: 'primary' },
};

const bundledImage: MediaAsset = {
  id: 'bundled',
  name: 'Bundled',
  kind: 'image',
  source: { kind: 'bundled', path: 'assets/hero.png' },
};

const remoteFont: MediaAsset = {
  id: 'brand-font',
  name: 'Brand font',
  kind: 'font',
  source: { kind: 'url', url: 'https://example.test/brand.woff2' },
};

const bundledFont: MediaAsset = {
  id: 'bundled-font',
  name: 'Bundled font',
  kind: 'font',
  source: { kind: 'bundled', path: 'assets/brand.ttf' },
};

describe('runtime media', () => {
  it('collects canonical media references recursively', () => {
    expect(
      collectRuntimeMediaReferenceIds({
        source: { mediaId: 'hero' },
        nested: [{ poster: { mediaId: 'stored' } }, { mediaId: 'hero' }],
      }),
    ).toEqual(['hero', 'stored']);
  });

  it('resolves stable URL media synchronously into component props', () => {
    const resolved = createSyncRuntimeMediaResolutionMap(['hero'], { hero: remoteImage });
    const props = replaceRuntimeMediaReferences(
      {
        source: { mediaId: 'hero' },
        missing: { mediaId: 'missing' },
      },
      resolved,
    );

    expect(props).toEqual({ source: 'https://example.test/hero.png' });
  });

  it('retains canonical font identity, kind, reference, and payload for component mappings', () => {
    const cache = createRuntimeMediaResolutionCache();
    const values = createSyncRuntimeMediaResolutionMap(['brand-font'], {
      'brand-font': remoteFont,
    });
    const first = createRuntimeMediaComponentResolutionMap({
      cache,
      ids: ['brand-font'],
      mediaAssets: { 'brand-font': remoteFont },
      values,
    });
    const second = createRuntimeMediaComponentResolutionMap({
      cache,
      ids: ['brand-font'],
      mediaAssets: { 'brand-font': remoteFont },
      values,
    });
    const props = replaceRuntimeMediaComponentReferences(
      { font: { mediaId: 'brand-font' } },
      first,
    );

    expect(props).toEqual({
      font: {
        asset: remoteFont,
        kind: 'font',
        payload: 'https://example.test/brand.woff2',
        reference: { mediaId: 'brand-font' },
      },
    });
    expect(first.get('brand-font')).toBe(second.get('brand-font'));
  });

  it('retains the host-resolved platform payload in the typed font envelope', async () => {
    const payload = 42;
    const cache = createRuntimeMediaResolutionCache();
    const resolvedPayload = await resolveRuntimeMediaAsset(bundledFont, () => payload, cache);
    expect(resolvedPayload).toBe(payload);
    const resolved = createRuntimeMediaComponentResolutionMap({
      cache,
      ids: ['bundled-font'],
      mediaAssets: { 'bundled-font': bundledFont },
      values: new Map([['bundled-font', payload]]),
    });

    expect(resolved.get('bundled-font')).toEqual({
      asset: bundledFont,
      kind: 'font',
      payload,
      reference: { mediaId: 'bundled-font' },
    });
  });

  it('keeps non-font component media props as their established scalar payloads', () => {
    const image: MediaAsset = {
      id: 'image',
      kind: 'image',
      name: 'Image',
      source: { kind: 'url', url: 'https://example.test/image.png' },
    };
    const video: MediaAsset = {
      id: 'video',
      kind: 'video',
      name: 'Video',
      source: { kind: 'url', url: 'https://example.test/video.mp4' },
    };
    const audio: MediaAsset = {
      id: 'audio',
      kind: 'audio',
      name: 'Audio',
      source: { kind: 'url', url: 'https://example.test/audio.mp3' },
    };
    const file: MediaAsset = {
      id: 'file',
      kind: 'file',
      name: 'File',
      source: { kind: 'url', url: 'https://example.test/file.pdf' },
    };
    const mediaAssets = { audio, file, image, video };
    const ids = Object.keys(mediaAssets);
    const props = replaceRuntimeMediaComponentReferences(
      {
        audio: { mediaId: 'audio' },
        file: { mediaId: 'file' },
        image: { mediaId: 'image' },
        video: { mediaId: 'video' },
      },
      createRuntimeMediaComponentResolutionMap({
        cache: createRuntimeMediaResolutionCache(),
        ids,
        mediaAssets,
        values: createSyncRuntimeMediaResolutionMap(ids, mediaAssets),
      }),
    );

    expect(props).toEqual({
      audio: 'https://example.test/audio.mp3',
      file: 'https://example.test/file.pdf',
      image: 'https://example.test/image.png',
      video: 'https://example.test/video.mp4',
    });
  });

  it('uses the host resolver for storage media and caches by asset and resolver', async () => {
    const cache = createRuntimeMediaResolutionCache();
    let calls = 0;
    const resolver = () => {
      calls += 1;
      return Promise.resolve('https://signed.example.test/hero.png');
    };

    const first = resolveRuntimeMediaAsset(storedImage, resolver, cache);
    const second = resolveRuntimeMediaAsset(storedImage, resolver, cache);

    expect(first).toBe(second);
    expect(await first).toBe('https://signed.example.test/hero.png');
    expect(calls).toBe(1);
  });

  it('delegates bundled media to the host without interpreting app-relative paths', async () => {
    const resolved = await resolveRuntimeMediaAsset(
      bundledImage,
      ({ asset }) => (asset.source.kind === 'bundled' ? 42 : null),
      createRuntimeMediaResolutionCache(),
    );

    expect(resolved).toBe(42);
  });

  it('does not reuse cached results when the host resolver changes', async () => {
    const cache = createRuntimeMediaResolutionCache();
    const firstResolver = () => 'https://one.example.test/hero.png';
    const secondResolver = () => 'https://two.example.test/hero.png';

    expect(await resolveRuntimeMediaAsset(storedImage, firstResolver, cache)).toBe(
      'https://one.example.test/hero.png',
    );
    expect(await resolveRuntimeMediaAsset(storedImage, secondResolver, cache)).toBe(
      'https://two.example.test/hero.png',
    );
  });

  it('normalizes host resolver failures to an unresolved media value', async () => {
    const value = await resolveRuntimeMediaAsset(
      storedImage,
      () => Promise.reject(new Error('provider unavailable')),
      createRuntimeMediaResolutionCache(),
    );

    expect(value).toBeNull();
  });

  it('leaves provider-backed media unresolved when no host resolver exists', async () => {
    const value = await resolveRuntimeMediaAsset(
      storedImage,
      undefined,
      createRuntimeMediaResolutionCache(),
    );

    expect(value).toBeNull();
  });
});
