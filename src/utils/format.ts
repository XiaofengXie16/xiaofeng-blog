/** "2025-10-13" → "Oct 13, 2025". Unparseable input is returned as-is. */
export function formatPostDate(date: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  if (!match) return date;
  const [, y, m, d] = match;
  const year = Number(y);
  const month = Number(m) - 1;
  const day = Number(d);
  const parsed = new Date(Date.UTC(year, month, day));
  // Out-of-range parts such as "2025-02-30" roll over to another day, so only
  // a date that survives the round trip is a real one.
  if (
    parsed.getUTCFullYear() !== year ||
    parsed.getUTCMonth() !== month ||
    parsed.getUTCDate() !== day
  ) {
    return date;
  }
  return parsed.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** Drops a subtitle after a colon: "Why Nations Fail: The Origins…" → "Why Nations Fail". */
export function shortTitle(title: string): string {
  return (title.split(":")[0] ?? title).trim();
}
