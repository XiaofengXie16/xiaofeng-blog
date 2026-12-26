import { hydrateRoot } from "react-dom/client";
import { islands, type IslandName } from "./registry";

/** Loads an island's component and hydrates its prerendered markup. Imported on demand. */
export async function hydrateIsland(element: HTMLElement) {
  const name = element.dataset["island"] as IslandName;
  const load = islands[name];
  if (!load) throw new Error("Unknown island: " + name);
  const Component = (await load()) as (props: object) => React.ReactNode;
  const props: object = JSON.parse(element.dataset["props"] ?? "{}");
  hydrateRoot(element, <Component {...props} />);
}
