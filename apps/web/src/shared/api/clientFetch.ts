import { getLocalizedRoute, isProtectedSection } from "@shared/config/locale";
import { signInPath } from "@shared/auth/session-paths";
import { ApiError, readApiError } from "./api-error";
import { queryClient } from "./query-client";

let readerRequests = new AbortController();

export function readerRequestSignal() {
  return readerRequests.signal;
}

export function clearReaderData() {
  readerRequests.abort();
  void queryClient.cancelQueries();
  queryClient.clear();
}

export function resetReaderSession() {
  clearReaderData();
  readerRequests = new AbortController();
}

export async function clientFetch(
  input: string,
  init: RequestInit = {},
  { reader = true }: { reader?: boolean } = {},
) {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  const signal = reader
    ? AbortSignal.any([readerRequests.signal, ...(init.signal ? [init.signal] : [])])
    : init.signal;
  const response = await fetch(`/api/bff${input}`, { ...init, headers, signal }).catch(
    (error: unknown) => {
      if (signal?.aborted) throw error;
      throw new ApiError("NETWORK_ERROR");
    },
  );
  if (!response.ok) {
    const error = await readApiError(response);
    if (reader && !signal?.aborted && error.code === "WEB_SESSION_ENDED") {
      const { pathname, search } = window.location;
      const route = getLocalizedRoute(pathname);
      if (route && isProtectedSection(route.section)) {
        clearReaderData();
        window.location.replace(signInPath(route.locale, pathname + search));
      }
    }
    throw error;
  }
  return response;
}
