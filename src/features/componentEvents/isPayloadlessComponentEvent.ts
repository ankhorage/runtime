import type { UiComponentMeta } from '@ankhorage/contracts';

/***
 * Reports whether published metadata explicitly declares that an event has no payload. An ordinary
 * event declaration is authoritative: it must list an empty set of payload fields itself, because
 * binding metadata may default an unspecified list to empty. A binding-only contract qualifies with
 * its own empty list. Missing or conflicting declarations leave the payload unspecified.
 */
export function isPayloadlessComponentEvent(
  meta: UiComponentMeta | undefined,
  eventName: string,
): boolean {
  const event = new Map(Object.entries(meta?.events ?? {})).get(eventName);
  const bindable = new Map(Object.entries(meta?.bindings?.events ?? {})).get(eventName);
  const bindingFields = bindable?.payload?.fields;
  const declaredFields = event === undefined ? bindingFields : event.payloadFields;

  return declaredFields?.length === 0 && (bindingFields?.length ?? 0) === 0;
}
