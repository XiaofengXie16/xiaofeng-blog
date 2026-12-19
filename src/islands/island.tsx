import type { ComponentType } from "react";
import type { IslandName } from "./registry";

/**
 * Wraps a component so the prerendered page marks where it hydrates. The
 * wrapper is `display: contents`, so it adds no box to the layout, and it
 * carries the props as JSON for the browser to hydrate with.
 */
export function island<P extends object>(name: IslandName, Component: ComponentType<P>) {
  function Island(props: P) {
    return (
      <div data-island={name} data-props={JSON.stringify(props)} style={{ display: "contents" }}>
        <Component {...props} />
      </div>
    );
  }
  Island.displayName = `Island(${name})`;
  return Island;
}
