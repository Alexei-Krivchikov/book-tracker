"use client";

import { createContext, useContext, useReducer, type ReactNode } from "react";

import { getShelf, type ShelfFilter } from "./shelf";

const ShelfContext = createContext<{
  filter: ShelfFilter;
  selectFilter: (filter: ShelfFilter) => void;
} | null>(null);

export function DemoShelfProvider({ children }: { children: ReactNode }) {
  const [filter, selectFilter] = useReducer(
    (_filter: ShelfFilter, next: ShelfFilter) => next,
    "all",
  );
  return <ShelfContext.Provider value={{ filter, selectFilter }}>{children}</ShelfContext.Provider>;
}

export function useDemoShelf() {
  const state = useContext(ShelfContext);
  if (!state) throw new Error("Missing demo shelf provider");
  return { ...state, ...getShelf(state.filter) };
}
