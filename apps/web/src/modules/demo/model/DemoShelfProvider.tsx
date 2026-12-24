"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useReducer,
  useRef,
  type ReactNode,
} from "react";

import type { Locale } from "@shared/config/locale";
import {
  findBook,
  initialSearchQuery,
  sampleBooks,
  searchCatalog,
  type SampleBook,
} from "./sample-books";
import { getShelf, getShelfMetrics, yearGoal, type ShelfFilter } from "./shelf";

export const searchTiming = { debounce: 400, response: 300 } as const;

export type DemoScreen = "shelf" | "search" | "stats";
export type SearchStatus = "idle" | "loading" | "ready";

type State = {
  screen: DemoScreen;
  filter: ShelfFilter;
  query: string | null;
  results: string[];
  searchStatus: SearchStatus;
  addedIds: string[];
  justAddedId: string | null;
  previewOpen: boolean;
};

type Action =
  | { type: "SHOW_SCREEN"; screen: DemoScreen }
  | { type: "SELECT_FILTER"; filter: ShelfFilter }
  | { type: "QUERY_CHANGED"; query: string }
  | { type: "SEARCH_STARTED" }
  | { type: "SEARCH_COMPLETED"; ids: string[] }
  | { type: "SEARCH_CLEARED" }
  | { type: "SEARCH_INITIALIZED"; query: string; ids: string[] }
  | { type: "ADD_BOOK"; id: string }
  | { type: "TOGGLE_PREVIEW" };

const initialState: State = {
  screen: "shelf",
  filter: "all",
  query: null,
  results: [],
  searchStatus: "idle",
  addedIds: [],
  justAddedId: null,
  previewOpen: false,
};

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "SHOW_SCREEN":
      return { ...state, screen: action.screen };
    case "TOGGLE_PREVIEW":
      return { ...state, previewOpen: !state.previewOpen };
    case "SELECT_FILTER":
      return { ...state, filter: action.filter };
    case "QUERY_CHANGED":
      return { ...state, query: action.query, searchStatus: "idle" };
    case "SEARCH_STARTED":
      return { ...state, searchStatus: "loading" };
    case "SEARCH_COMPLETED":
      return { ...state, results: action.ids, searchStatus: "ready" };
    case "SEARCH_CLEARED":
      return { ...state, query: "", results: [], searchStatus: "idle" };
    case "SEARCH_INITIALIZED":
      if (state.query !== null) return state;
      return { ...state, query: action.query, results: action.ids, searchStatus: "ready" };
    case "ADD_BOOK": {
      if (
        state.addedIds.includes(action.id) ||
        sampleBooks.some((book) => book.id === action.id) ||
        !findBook(action.id)
      ) {
        return state;
      }
      return {
        ...state,
        addedIds: [...state.addedIds, action.id],
        justAddedId: action.id,
        filter: "all",
        screen: "shelf",
      };
    }
  }
}

type ContextValue = {
  screen: DemoScreen;
  showScreen: (screen: DemoScreen) => void;
  filter: ShelfFilter;
  selectFilter: (filter: ShelfFilter) => void;
  books: readonly SampleBook[];
  total: number;
  metrics: ReturnType<typeof getShelfMetrics>;
  goal: typeof yearGoal;
  justAddedId: string | null;
  previewOpen: boolean;
  togglePreview: () => void;
  query: string;
  queryChanged: (query: string) => void;
  submitSearch: (query: string) => void;
  clearSearch: () => void;
  initializeSearch: (locale: Locale) => void;
  searchStatus: SearchStatus;
  results: readonly SampleBook[];
  addBook: (id: string) => void;
  isOnShelf: (id: string) => boolean;
};

const DemoShelfContext = createContext<ContextValue | null>(null);

export function DemoShelfProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  const timers = useRef<{
    debounce?: ReturnType<typeof setTimeout>;
    response?: ReturnType<typeof setTimeout>;
  }>({});
  const searchToken = useRef(0);

  function clearTimers() {
    clearTimeout(timers.current.debounce);
    clearTimeout(timers.current.response);
    timers.current = {};
  }

  function runSearch(query: string) {
    clearTimers();
    const trimmed = query.trim();
    const token = ++searchToken.current;
    if (!trimmed) {
      dispatch({ type: "SEARCH_CLEARED" });
      return;
    }

    dispatch({ type: "SEARCH_STARTED" });
    timers.current.response = setTimeout(() => {
      if (searchToken.current !== token) return;
      dispatch({ type: "SEARCH_COMPLETED", ids: searchCatalog(trimmed) });
    }, searchTiming.response);
  }

  function queryChanged(query: string) {
    clearTimers();
    searchToken.current += 1;
    dispatch({ type: "QUERY_CHANGED", query });
    if (!query.trim()) {
      dispatch({ type: "SEARCH_CLEARED" });
      return;
    }
    timers.current.debounce = setTimeout(() => runSearch(query), searchTiming.debounce);
  }

  function submitSearch(query: string) {
    clearTimeout(timers.current.debounce);
    runSearch(query);
  }

  function clearSearch() {
    clearTimers();
    searchToken.current += 1;
    dispatch({ type: "SEARCH_CLEARED" });
  }

  const initializeSearch = useCallback((locale: Locale) => {
    const query = initialSearchQuery[locale];
    dispatch({ type: "SEARCH_INITIALIZED", query, ids: searchCatalog(query) });
  }, []);

  useEffect(() => {
    return () => {
      clearTimeout(timers.current.debounce);
      clearTimeout(timers.current.response);
      searchToken.current += 1;
    };
  }, []);

  const addedBooks = state.addedIds
    .map((id) => findBook(id))
    .filter((book): book is SampleBook => Boolean(book));
  const shelf = getShelf(state.filter, addedBooks);
  const results = state.results
    .map((id) => findBook(id))
    .filter((book): book is SampleBook => Boolean(book));

  const value: ContextValue = {
    screen: state.screen,
    showScreen: (screen) => dispatch({ type: "SHOW_SCREEN", screen }),
    filter: state.filter,
    selectFilter: (filter) => dispatch({ type: "SELECT_FILTER", filter }),
    books: shelf.books,
    total: shelf.total,
    metrics: getShelfMetrics(addedBooks),
    goal: yearGoal,
    justAddedId: state.justAddedId,
    previewOpen: state.previewOpen,
    togglePreview: () => dispatch({ type: "TOGGLE_PREVIEW" }),
    query: state.query ?? "",
    queryChanged,
    submitSearch,
    clearSearch,
    initializeSearch,
    searchStatus: state.searchStatus,
    results,
    addBook: (id) => dispatch({ type: "ADD_BOOK", id }),
    isOnShelf: (id) => sampleBooks.some((book) => book.id === id) || state.addedIds.includes(id),
  };

  return <DemoShelfContext.Provider value={value}>{children}</DemoShelfContext.Provider>;
}

export function useDemoShelf() {
  const value = useContext(DemoShelfContext);
  if (!value) throw new Error("Missing demo shelf provider");
  return value;
}
