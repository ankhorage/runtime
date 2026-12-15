import React, { createContext, use, useMemo } from 'react';

import {
  createRuntimeMediaResolutionCache,
  type RuntimeMediaResolutionCache,
} from './runtimeMedia.js';

const RuntimeMediaCacheContext = createContext<null | RuntimeMediaResolutionCache>(null);

export function useRuntimeMediaResolutionCache(): RuntimeMediaResolutionCache {
  const inherited = use(RuntimeMediaCacheContext);
  const local = useMemo(() => createRuntimeMediaResolutionCache(), []);
  return inherited ?? local;
}

export function RuntimeMediaResolutionCacheProvider(props: {
  readonly children: React.ReactNode;
  readonly value: RuntimeMediaResolutionCache;
}) {
  return <RuntimeMediaCacheContext value={props.value}>{props.children}</RuntimeMediaCacheContext>;
}
