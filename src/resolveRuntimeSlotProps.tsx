import type React from 'react';

import type { UiComponentMeta, UiNode } from '@ankhorage/contracts';

/*** The default slot is carried by `children`, never by a named slot prop. */
const DEFAULT_SLOT_NAME = 'children';

/***
 * Renders each authored named slot that the component's published metadata declares and returns
 * the rendered nodes keyed by slot name, ready to be passed as the component's matching props.
 * Slots the metadata does not declare are not rendered.
 */
export function resolveRuntimeSlotProps(args: {
  readonly meta: UiComponentMeta | undefined;
  readonly node: UiNode;
  readonly renderSlotNode: (slotNode: UiNode) => React.ReactNode;
}): Record<string, React.ReactNode> {
  const declaredSlots = args.meta?.slots;
  if (args.node.slots === undefined || declaredSlots === undefined) return {};

  return Object.fromEntries(
    Object.entries(args.node.slots)
      .filter(
        ([slotName, slotNodes]) =>
          slotName !== DEFAULT_SLOT_NAME &&
          Object.hasOwn(declaredSlots, slotName) &&
          slotNodes.length > 0,
      )
      .map(([slotName, slotNodes]) => [slotName, slotNodes.map(args.renderSlotNode)]),
  );
}
