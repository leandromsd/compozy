/** The list, its query and the rows that are loaded. */
import { useEffect, useState } from "react";

import type { Filter } from "@compozy/ui";

import { runQuery, type GroupBy, type ListQuery, type ListResult, type SortBy } from "./query";
import type { ListNotice, ListScenario } from "./scenarios";

const PAGE = 100;
/** Rows left below the last visible one when the next page starts to load. */
const AHEAD = 20;
/** A read long enough to see. */
const READ_MS = 1200;

export interface ViewChoices {
  sortBy: SortBy;
  groupBy: GroupBy;
}

const DEFAULTS: ViewChoices = {
  sortBy: "attention",
  groupBy: "none",
};

export interface CaseListModel {
  text: string;
  setText: (text: string) => void;
  filters: Filter<string>[];
  setFilters: (filters: Filter<string>[]) => void;
  clear: () => void;
  noWork: boolean;
  toggleNoWork: () => void;
  choices: ViewChoices;
  change: (next: Partial<ViewChoices>) => void;
  /** `null`: every choice is the default one. */
  reset: (() => void) | null;
  result: ListResult;
  /** No case and no signal at all, whatever the query says. */
  empty: boolean;
  loaded: ListResult["items"];
  hasMore: boolean;
  showUpTo: (index: number) => void;
  /** No read ended yet. */
  loading: boolean;
  notice: ListNotice | null;
  dismiss: () => void;
  /** Reads again. Rows that are already here stay in place. */
  retry: () => void;
}

export function useCaseList(scenario: ListScenario): CaseListModel {
  const { retried } = scenario;
  const [cases, setCases] = useState(scenario.cases);
  const [retrying, setRetrying] = useState(false);
  const [text, setText] = useState(scenario.text ?? "");
  const [filters, setFilters] = useState<Filter<string>[]>(scenario.filters ?? []);
  const [noWork, setNoWork] = useState(scenario.noWork ?? false);
  const [choices, setChoices] = useState<ViewChoices>({
    ...DEFAULTS,
    groupBy: scenario.groupBy ?? DEFAULTS.groupBy,
  });
  const [count, setCount] = useState(PAGE);
  const [notice, setNotice] = useState<ListNotice | null>(scenario.notice ?? null);
  useEffect(() => {
    if (!retrying) return;
    const read = setTimeout(() => {
      if (retried) setCases(retried);
      setRetrying(false);
    }, READ_MS);
    return () => clearTimeout(read);
  }, [retrying, retried]);
  const query: ListQuery = { text, filters, noWork, ...choices };
  const result = runQuery(cases, query);
  const changed = choices.sortBy !== DEFAULTS.sortBy || choices.groupBy !== DEFAULTS.groupBy;
  return {
    text,
    setText,
    filters,
    setFilters,
    clear: () => {
      setText("");
      setFilters([]);
    },
    noWork,
    toggleNoWork: () => setNoWork(shown => !shown),
    choices,
    change: next => setChoices(previous => ({ ...previous, ...next })),
    reset: changed ? () => setChoices(DEFAULTS) : null,
    result,
    empty: cases.length === 0,
    loaded: result.items.slice(0, count),
    hasMore: result.items.length > count,
    showUpTo: index => {
      if (index + AHEAD >= count && count < result.items.length) setCount(count + PAGE);
    },
    loading: retrying || (scenario.loading ?? false),
    notice,
    dismiss: () => setNotice(null),
    retry: () => {
      setNotice(null);
      if (cases.length === 0) setRetrying(true);
    },
  };
}
