"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

export const libraryFilters = ["all", "planned", "reading", "completed", "dropped"] as const;
export type LibraryFilter = (typeof libraryFilters)[number];

type FilterState = {
  filter: LibraryFilter;
  setFilter: (filter: LibraryFilter) => void;
};

const LibraryFilterContext = createContext<FilterState | null>(null);

export function LibraryFilterProvider({ children }: { children: ReactNode }) {
  const [filter, setFilter] = useState<LibraryFilter>("all");
  return (
    <LibraryFilterContext.Provider value={{ filter, setFilter }}>
      {children}
    </LibraryFilterContext.Provider>
  );
}

export function useLibraryFilter() {
  const shared = useContext(LibraryFilterContext);
  const [localFilter, setLocalFilter] = useState<LibraryFilter>("all");
  return shared ?? { filter: localFilter, setFilter: setLocalFilter };
}
