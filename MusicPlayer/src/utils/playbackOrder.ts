export type RepeatMode = "off" | "all" | "one";
type Identified = { id: string };

export function uniqueQueue<T extends Identified>(items: T[]): T[] {
  return [...new Map(items.map((item) => [item.id, item])).values()];
}

// Fisher–Yates: play the selected item first, then each other item once.
export function shuffleIds<T extends Identified>(items: T[], currentId: string, random = Math.random): string[] {
  const rest = uniqueQueue(items).map((item) => item.id).filter((id) => id !== currentId);
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [rest[i], rest[j]] = [rest[j], rest[i]];
  }
  return items.some((item) => item.id === currentId) ? [currentId, ...rest] : rest;
}

export function orderedQueue<T extends Identified>(items: T[], order: string[], shuffled: boolean): T[] {
  if (!shuffled) return items;
  const remaining = new Map(items.map((item) => [item.id, item]));
  const result: T[] = [];
  for (const id of order) {
    const item = remaining.get(id);
    if (item) { result.push(item); remaining.delete(id); }
  }
  return [...result, ...remaining.values()];
}

export function nextItem<T extends Identified>(items: T[], currentId: string, repeat: RepeatMode, ended = false): T | undefined {
  const index = items.findIndex((item) => item.id === currentId);
  if (ended && repeat === "one" && index >= 0) return items[index];
  return items[index + 1] ?? (repeat === "all" ? items[0] : undefined);
}

export function previousItem<T extends Identified>(items: T[], currentId: string, repeat: RepeatMode): T | undefined {
  const index = items.findIndex((item) => item.id === currentId);
  return index > 0 ? items[index - 1] : repeat === "all" && items.length > 1 ? items[items.length - 1] : undefined;
}

export function nextRepeat(repeat: RepeatMode): RepeatMode {
  return repeat === "off" ? "one" : repeat === "one" ? "all" : "off";
}
