import { useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import { CommandAgent } from "./CommandAgent";

/**
 * Renders the palette into its own React root, once, on first open. It stays
 * mounted afterwards so closing it doesn't reset its rate limiter.
 */
export function mountCommandAgent(onClose: () => void) {
  let open = false;
  const listeners = new Set<() => void>();
  const subscribe = (listener: () => void) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  };
  const getOpen = () => open;

  function Host() {
    const isOpen = useSyncExternalStore(subscribe, getOpen, getOpen);
    return <CommandAgent isOpen={isOpen} onClose={onClose} />;
  }

  const container = document.createElement("div");
  container.className = "text-ink";
  document.body.append(container);
  createRoot(container).render(<Host />);

  return {
    setOpen(next: boolean) {
      open = next;
      for (const listener of listeners) listener();
    },
  };
}
