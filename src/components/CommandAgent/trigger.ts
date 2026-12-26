/**
 * The ⌘K palette's trigger, without React: any element with
 * `data-command-agent` toggles it, as does Mod+K (⌘ on Apple devices, Ctrl
 * elsewhere). The palette itself (React, search and AI) loads on first open,
 * and an opening after a failed load tries again.
 */
import { isToggleShortcut } from "./shortcut";

type Panel = { setOpen: (open: boolean) => void };

let panel: "unloaded" | "loading" | "failed" | Panel = "unloaded";
let isOpen = false;
let notice: HTMLElement | undefined;

function showNotice(text: string) {
  notice?.remove();
  notice = document.createElement("div");
  notice.setAttribute("role", "status");
  notice.className = "fixed right-4 bottom-4 z-50 rounded-2xl bg-cream p-4 text-ink shadow-lg";
  notice.textContent = text;
  const close = document.createElement("button");
  close.type = "button";
  close.className = "ml-3 underline";
  close.textContent = "Close";
  close.addEventListener("click", () => setOpen(false));
  notice.append(close);
  document.body.append(notice);
}

function hideNotice() {
  notice?.remove();
  notice = undefined;
}

export function setOpen(open: boolean) {
  isOpen = open;
  if (typeof panel === "object") return panel.setOpen(open);
  if (!open) return hideNotice();
  if (panel === "loading") return;
  panel = "loading";
  showNotice("Loading search…");
  import("./mount")
    .then(({ mountCommandAgent }) => {
      panel = mountCommandAgent(() => setOpen(false));
      hideNotice();
      panel.setOpen(isOpen);
    })
    .catch(() => {
      panel = "failed";
      if (isOpen) showNotice("Search couldn't load. Close and try again.");
    });
}

export const toggle = () => setOpen(!isOpen);

export function installCommandAgent() {
  document.addEventListener("click", (event) => {
    if ((event.target as Element | null)?.closest?.("[data-command-agent]")) toggle();
  });
  document.addEventListener("keydown", (event) => {
    if (!isToggleShortcut(event)) return;
    event.preventDefault();
    toggle();
  });
}
