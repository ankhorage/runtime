import type { BindingSearchNormalization } from '@ankhorage/contracts';

/*** Removes the declared literals and then applies the transforms in their declared order. */
export function normalizeSearchText(
  text: string,
  normalization: BindingSearchNormalization | undefined,
): string {
  const removed = (normalization?.remove ?? []).reduce(
    (current, literal) => current.split(literal).join(''),
    text,
  );
  return (normalization?.transforms ?? []).reduce((current, transform) => {
    if (transform === 'trim') return current.trim();
    return transform === 'uppercase' ? current.toUpperCase() : current.toLowerCase();
  }, removed);
}
