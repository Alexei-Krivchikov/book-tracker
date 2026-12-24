"use client";

import { createContext, useContext, useState, type ReactNode } from "react";
import { useSearchBooksQuery } from "@entities/book/api/queries";

function useSearchDraftState() {
  const [query, setQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const search = useSearchBooksQuery(submittedQuery);
  return { query, setQuery, submittedQuery, setSubmittedQuery, search };
}

const SearchDraftContext = createContext<ReturnType<typeof useSearchDraftState> | null>(null);

export function SearchDraftProvider({ children }: { children: ReactNode }) {
  return (
    <SearchDraftContext.Provider value={useSearchDraftState()}>
      {children}
    </SearchDraftContext.Provider>
  );
}

export function useSearchDraft() {
  const draft = useContext(SearchDraftContext);
  if (!draft) throw new Error("SearchDraftProvider is required");
  return draft;
}
