/** Arrow keys over a windowed list: a row that is not mounted scrolls into view first. */
import { useRef, useState, type KeyboardEvent } from "react";

import type { VirtualListController } from "@compozy/ui";

import type { ListItem } from "./query";

const SCROLL_FRAMES = 120;

export function useRowKeys(list: VirtualListController<ListItem>, rows: readonly ListItem[]) {
  const region = useRef<HTMLDivElement>(null);
  /** The frame that looks for a row still to come. `null`: no key waits for one. */
  const pending = useRef<number | null>(null);
  const [active, setActive] = useState(0);
  const cases = rows.filter(row => row.kind === "case");
  const current = Math.min(active, Math.max(0, cases.length - 1));
  // Without its row on the page, the tab stop goes to a row in sight: the middle one, because the
  // list also mounts some rows above and below the ones that show.
  const onPage = list.virtualItems.flatMap(({ index }) => {
    const row = rows[index];
    return row?.kind === "case" ? [row.position] : [];
  });
  const stop = onPage.includes(current)
    ? current
    : (onPage[Math.floor(onPage.length / 2)] ?? current);

  // The list scrolls smoothly, so a far row takes a while to mount. Only the last key counts.
  const focus = (position: number, tries = SCROLL_FRAMES) => {
    if (pending.current !== null) cancelAnimationFrame(pending.current);
    pending.current = null;
    const row = region.current?.querySelector<HTMLElement>(`[data-row="${position}"]`);
    if (row) {
      row.focus();
      return;
    }
    if (tries > 0) pending.current = requestAnimationFrame(() => focus(position, tries - 1));
  };
  const onKeyDown = (event: KeyboardEvent<HTMLElement>) => {
    const moves: Record<string, number> = {
      ArrowDown: current + 1,
      ArrowUp: current - 1,
      Home: 0,
      End: cases.length - 1,
    };
    const next = moves[event.key];
    const target = event.target instanceof HTMLElement ? event.target.dataset.row : undefined;
    if (next === undefined || target === undefined) return;
    event.preventDefault();
    const position = Math.max(0, Math.min(cases.length - 1, next));
    const row = cases[position];
    if (!row) return;
    setActive(position);
    const mounted = region.current?.querySelector(`[data-row="${position}"]`);
    // A key that still waits also still scrolls, and would carry a mounted row out of the list.
    if (!mounted || pending.current !== null) list.scrollToKey(row.id, "center");
    focus(position);
  };
  return { region, stop, onKeyDown, onFocusRow: setActive };
}
