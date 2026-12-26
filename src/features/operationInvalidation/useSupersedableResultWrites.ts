import React from 'react';

import type { BindingValue } from '@ankhorage/contracts';

import type {
  RuntimeBindingResultCache,
  RuntimeBindingResultWriter,
} from '../../runtimeBindings.js';

interface ResultWrite {
  readonly order: number;
  readonly value: BindingValue | undefined;
}

interface ResultWrites {
  readonly dependencyKey: string;
  readonly entries: Readonly<Record<string, ResultWrite>>;
}

/*** Holds event-written result slots so that a later authoritative read can replace them.
 *
 * Writes belong to one loader request key; a writer retained from an earlier key is ignored.
 */
export function useSupersedableResultWrites(dependencyKey: string): {
  readonly slots: RuntimeBindingResultCache;
  readonly write: RuntimeBindingResultWriter;
  readonly mark: () => number;
  readonly reset: () => void;
  readonly supersede: (slots: readonly string[], mark: number) => void;
} {
  const [writes, setWrites] = React.useState<ResultWrites>({ dependencyKey, entries: {} });
  const order = React.useRef(0);
  const activeKey = React.useRef(dependencyKey);
  React.useLayoutEffect(() => {
    activeKey.current = dependencyKey;
  }, [dependencyKey]);

  const write = React.useCallback(
    (slot: string, value: BindingValue | undefined) => {
      if (activeKey.current !== dependencyKey) return;
      order.current += 1;
      const entry = { order: order.current, value };
      setWrites((current) => ({
        dependencyKey,
        entries: {
          ...(current.dependencyKey === dependencyKey ? current.entries : {}),
          [slot]: entry,
        },
      }));
    },
    [dependencyKey],
  );
  const mark = React.useCallback(() => order.current, []);
  const reset = React.useCallback(() => {
    setWrites((current) => ({ ...current, entries: {} }));
  }, []);
  const supersede = React.useCallback((slots: readonly string[], upTo: number) => {
    setWrites((current) => omitSupersededWrites(current, slots, upTo));
  }, []);
  const slots = React.useMemo(
    () => readWrittenSlots(writes, dependencyKey),
    [dependencyKey, writes],
  );

  return { mark, reset, slots, supersede, write };
}

/*** Removes writes to the given slots that happened no later than the mark. */
function omitSupersededWrites(
  writes: ResultWrites,
  slots: readonly string[],
  upTo: number,
): ResultWrites {
  const entries = Object.entries(writes.entries).filter(
    ([slot, entry]) => !slots.includes(slot) || entry.order > upTo,
  );
  return { dependencyKey: writes.dependencyKey, entries: Object.fromEntries(entries) };
}

/*** Projects the writes that belong to the active request key into result slot values. */
function readWrittenSlots(writes: ResultWrites, dependencyKey: string): RuntimeBindingResultCache {
  if (writes.dependencyKey !== dependencyKey) return {};
  return Object.fromEntries(
    Object.entries(writes.entries).map(([slot, entry]) => [slot, entry.value]),
  );
}
