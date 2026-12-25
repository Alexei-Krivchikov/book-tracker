"use client";

import { QueryClientProvider } from "@tanstack/react-query";
import { clearReaderData, resetReaderSession } from "@shared/api/clientFetch";
import { queryClient } from "@shared/api/query-client";
import { listenForReaderSessionChanges } from "@shared/auth/session-events";
import { getLocalizedRoute, isProtectedSection } from "@shared/config/locale";
import { useEffect, type ReactNode } from "react";

interface Props {
  children: ReactNode;
}

export const QueryProvider = ({ children }: Props) => {
  useEffect(
    () =>
      listenForReaderSessionChanges(() => {
        const route = getLocalizedRoute(window.location.pathname);
        if (route && isProtectedSection(route.section)) {
          clearReaderData();
          window.location.reload();
        } else {
          resetReaderSession();
        }
      }),
    [],
  );

  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
};
