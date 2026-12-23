type Callback = (...args: unknown[]) => unknown;

interface CallbackSlot {
  current: unknown;
  readonly stable: Callback;
}

/*** Creates the stable callbacks owned by one mounted component and node identity. */
export function createRuntimeEventCallbackStore() {
  const slots = new Map<string, CallbackSlot>();

  return {
    /*** Returns the stable callback of one prop, creating it with its first handler. */
    bind(propName: string, handler: unknown): Callback {
      const slot = slots.get(propName) ?? createCallbackSlot(handler);
      slots.set(propName, slot);
      return slot.stable;
    },
    /*** Points every stable callback at the handler of the committed props. */
    commit(props: Readonly<Record<string, unknown>>): void {
      const handlers = new Map(Object.entries(props));
      for (const [propName, slot] of slots) slot.current = handlers.get(propName);
    },
  };
}

/*** Creates one stable callback that reads its handler at invocation time. */
function createCallbackSlot(initial: unknown): CallbackSlot {
  const slot: CallbackSlot = {
    current: initial,
    stable: (...args) =>
      typeof slot.current === 'function' ? (slot.current as Callback)(...args) : undefined,
  };
  return slot;
}
