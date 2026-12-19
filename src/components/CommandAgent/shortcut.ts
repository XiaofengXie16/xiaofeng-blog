const isApple = () => /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent);

/** True for Mod+K pressed fresh (not a held key repeating). */
export function isToggleShortcut(
  event: Pick<KeyboardEvent, "key" | "metaKey" | "ctrlKey" | "altKey" | "shiftKey" | "repeat">,
  apple = isApple(),
) {
  const mod = apple ? event.metaKey && !event.ctrlKey : event.ctrlKey && !event.metaKey;
  return (
    mod && !event.altKey && !event.shiftKey && !event.repeat && event.key.toLowerCase() === "k"
  );
}
