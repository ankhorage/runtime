import {
  isMediaAssetReference,
  type MediaAsset,
  type MediaAssetReference,
  type MediaAssetRegistry,
} from '@ankhorage/contracts';

export type RuntimeResolvedMediaValue = number | Readonly<Record<string, unknown>> | string;

export interface RuntimeResolvedMediaAsset {
  readonly asset: MediaAsset;
  readonly kind: MediaAsset['kind'];
  readonly payload: RuntimeResolvedMediaValue;
  readonly reference: MediaAssetReference;
}

export interface RuntimeMediaAssetResolverArgs {
  readonly asset: MediaAsset;
}

export type RuntimeMediaAssetResolver = (
  args: RuntimeMediaAssetResolverArgs,
) => null | Promise<null | RuntimeResolvedMediaValue> | RuntimeResolvedMediaValue;

export interface RuntimeMediaResolutionCache {
  readonly componentValues: WeakMap<
    MediaAsset,
    Map<RuntimeResolvedMediaValue, RuntimeResolvedMediaAsset>
  >;
  readonly resolverValues: WeakMap<
    MediaAsset,
    WeakMap<RuntimeMediaAssetResolver, Promise<null | RuntimeResolvedMediaValue>>
  >;
}

const OMIT_MEDIA_VALUE = Symbol('omit-runtime-media-value');

/*** Create one renderer-local cache for resolver results and component media identities. */
export function createRuntimeMediaResolutionCache(): RuntimeMediaResolutionCache {
  return { componentValues: new WeakMap(), resolverValues: new WeakMap() };
}

export function collectRuntimeMediaReferenceIds(value: unknown): readonly string[] {
  const ids = new Set<string>();
  collectMediaReferenceIds(value, ids);
  return [...ids].sort();
}

export function replaceRuntimeMediaReferences(
  value: unknown,
  resolvedById: ReadonlyMap<string, RuntimeResolvedMediaValue>,
): unknown {
  const replaced = replaceMediaValue(
    value,
    (reference) => resolvedById.get(reference.mediaId.trim()) ?? OMIT_MEDIA_VALUE,
  );
  return replaced === OMIT_MEDIA_VALUE ? undefined : replaced;
}

export function resolveRuntimeMediaAsset(
  asset: MediaAsset,
  resolver: RuntimeMediaAssetResolver | undefined,
  cache: RuntimeMediaResolutionCache,
): Promise<null | RuntimeResolvedMediaValue> {
  if (asset.source.kind === 'url') return Promise.resolve(asset.source.url);
  if (!resolver) return Promise.resolve(null);

  let resolverCache = cache.resolverValues.get(asset);
  if (!resolverCache) {
    resolverCache = new WeakMap();
    cache.resolverValues.set(asset, resolverCache);
  }

  const cached = resolverCache.get(resolver);
  if (cached) return cached;

  const pending = Promise.resolve(resolver({ asset })).catch(() => null);
  resolverCache.set(resolver, pending);
  return pending;
}

export function createSyncRuntimeMediaResolutionMap(
  ids: readonly string[],
  mediaAssets: MediaAssetRegistry | undefined,
): Map<string, RuntimeResolvedMediaValue> {
  const resolved = new Map<string, RuntimeResolvedMediaValue>();

  for (const id of ids) {
    const asset = mediaAssets?.[id];
    if (asset?.source.kind === 'url') resolved.set(id, asset.source.url);
  }

  return resolved;
}

/*** Resolve component props while retaining canonical identity only for font assets. */
export function replaceRuntimeMediaComponentReferences(
  value: unknown,
  resolvedById: ReadonlyMap<string, RuntimeResolvedMediaAsset>,
): unknown {
  const replaced = replaceMediaValue(value, (reference) => {
    const resolved = resolvedById.get(reference.mediaId.trim());
    if (!resolved) return OMIT_MEDIA_VALUE;
    return resolved.kind === 'font' ? resolved : resolved.payload;
  });
  return replaced === OMIT_MEDIA_VALUE ? undefined : replaced;
}

/*** Build stable resolved-media envelopes from the existing Runtime media resolver payloads. */
export function createRuntimeMediaComponentResolutionMap(args: {
  readonly cache: RuntimeMediaResolutionCache;
  readonly ids: readonly string[];
  readonly values: ReadonlyMap<string, RuntimeResolvedMediaValue>;
  readonly mediaAssets?: MediaAssetRegistry;
}): Map<string, RuntimeResolvedMediaAsset> {
  const resolved = new Map<string, RuntimeResolvedMediaAsset>();

  for (const id of args.ids) {
    const asset = args.mediaAssets?.[id];
    const payload = args.values.get(id) ?? getSyncRuntimeMediaValue(asset);
    if (!asset || payload === undefined) continue;
    resolved.set(id, getRuntimeResolvedMediaAsset(asset, payload, args.cache));
  }

  return resolved;
}

function collectMediaReferenceIds(value: unknown, ids: Set<string>): void {
  if (isMediaAssetReference(value)) {
    ids.add(value.mediaId.trim());
    return;
  }

  if (Array.isArray(value)) {
    value.forEach((item) => collectMediaReferenceIds(item, ids));
    return;
  }

  if (!isPlainObject(value)) return;
  Object.values(value).forEach((item) => collectMediaReferenceIds(item, ids));
}

/*** Recursively replace authored media references while preserving the surrounding prop shape. */
function replaceMediaValue(
  value: unknown,
  resolveReference: (reference: MediaAssetReference) => unknown,
): unknown {
  if (isMediaAssetReference(value)) {
    return resolveReference(value);
  }

  if (Array.isArray(value)) {
    return value.map((item) => {
      const replaced = replaceMediaValue(item, resolveReference);
      return replaced === OMIT_MEDIA_VALUE ? undefined : replaced;
    });
  }

  if (!isPlainObject(value)) return value;

  const result: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value)) {
    const replaced = replaceMediaValue(item, resolveReference);
    if (replaced !== OMIT_MEDIA_VALUE) result[key] = replaced;
  }
  return result;
}

function getSyncRuntimeMediaValue(
  asset: MediaAsset | undefined,
): RuntimeResolvedMediaValue | undefined {
  return asset?.source.kind === 'url' ? asset.source.url : undefined;
}

function getRuntimeResolvedMediaAsset(
  asset: MediaAsset,
  payload: RuntimeResolvedMediaValue,
  cache: RuntimeMediaResolutionCache,
): RuntimeResolvedMediaAsset {
  let values = cache.componentValues.get(asset);
  if (!values) {
    values = new Map();
    cache.componentValues.set(asset, values);
  }

  const cached = values.get(payload);
  if (cached) return cached;

  const resolved: RuntimeResolvedMediaAsset = {
    asset,
    kind: asset.kind,
    payload,
    reference: { mediaId: asset.id },
  };
  values.set(payload, resolved);
  return resolved;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false;
  const prototype = Reflect.getPrototypeOf(value);
  return prototype === Object.prototype || prototype === null;
}
