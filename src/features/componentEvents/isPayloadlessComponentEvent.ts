import type { UiComponentMeta } from '@ankhorage/contracts';

/***
 * Reports whether published metadata explicitly declares that an event has no payload. An event
 * qualifies only when at least one payload field list is published and every published list is
 * empty. Missing metadata or a missing field list leaves the payload unspecified.
 */
export function isPayloadlessComponentEvent(
  meta: UiComponentMeta | undefined,
  eventName: string,
): boolean {
  const event = new Map(Object.entries(meta?.events ?? {})).get(eventName);
  const bindable = new Map(Object.entries(meta?.bindings?.events ?? {})).get(eventName);
  const declarations = [event?.payloadFields, bindable?.payload?.fields].filter(
    (fields) => fields !== undefined,
  );

  return declarations.length > 0 && declarations.every((fields) => fields.length === 0);
}
