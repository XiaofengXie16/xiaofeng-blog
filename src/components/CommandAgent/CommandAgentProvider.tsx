import { createContext, use, useReducer, type ReactNode } from "react";
import { useHotkey } from "@tanstack/react-hotkeys";
import type { CommandAgent } from "./CommandAgent";

const loadCommandAgent = () => import("./CommandAgent");

/** Whether the palette is open, and how far loading its panel has got. */
type PaletteState = {
  isOpen: boolean;
  panel: "unloaded" | "loading" | "failed" | typeof CommandAgent;
};

type PaletteEvent =
  | { type: "toggle" }
  | { type: "close" }
  | { type: "loaded"; panel: typeof CommandAgent }
  | { type: "failed" };

function reducer(state: PaletteState, event: PaletteEvent): PaletteState {
  switch (event.type) {
    case "toggle": {
      if (state.isOpen) return { ...state, isOpen: false };
      // An opening after a failed load tries again.
      const retry = state.panel === "unloaded" || state.panel === "failed";
      return { isOpen: true, panel: retry ? "loading" : state.panel };
    }
    case "close":
      return { ...state, isOpen: false };
    case "loaded":
      return { ...state, panel: event.panel };
    case "failed":
      return { ...state, panel: "failed" };
  }
}

const ToggleContext = createContext<() => void>(() => {});

/** What the header and home page call to open or close the palette. */
export const useToggleCommandAgent = () => use(ToggleContext);

/**
 * Owns the ⌘K palette: the shortcut, its open state, and loading search and
 * AI only once someone first opens it.
 */
export function CommandAgentProvider({ children }: { children: ReactNode }) {
  const [{ isOpen, panel }, dispatch] = useReducer(reducer, {
    isOpen: false,
    panel: "unloaded",
  });
  const toggle = () => dispatch({ type: "toggle" });
  const close = () => dispatch({ type: "close" });

  useHotkey("Mod+K", toggle, {
    requireReset: true,
    meta: { name: "Toggle command agent" },
  });

  // The loading notice starts the import; it mounts again for each retry.
  const loadPanel = () => {
    void loadCommandAgent()
      .then((module) => dispatch({ type: "loaded", panel: module.CommandAgent }))
      .catch(() => dispatch({ type: "failed" }));
  };

  let palette: ReactNode = null;
  if (typeof panel === "function") {
    // Kept mounted once loaded, so closing it doesn't reset its rate limiter.
    const Panel = panel;
    palette = <Panel isOpen={isOpen} onClose={close} />;
  } else if (isOpen) {
    palette = (
      <div
        ref={panel === "loading" ? loadPanel : undefined}
        role="status"
        className="fixed right-4 bottom-4 z-50 rounded-2xl bg-cream p-4 text-ink shadow-lg"
      >
        {panel === "failed" ? "Search couldn't load. Close and try again." : "Loading search…"}
        <button type="button" onClick={close} className="ml-3 underline">
          Close
        </button>
      </div>
    );
  }

  return (
    <ToggleContext value={toggle}>
      {children}
      {palette}
    </ToggleContext>
  );
}
