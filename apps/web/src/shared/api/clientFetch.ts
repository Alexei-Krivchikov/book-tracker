import { getSession } from "next-auth/react";
import { API_URL } from "@shared/config/api";
import { ApiError, readApiError } from "./api-error";

export async function clientFetch(input: string, init: RequestInit = {}) {
  const session = await getSession();
  const headers = new Headers(init.headers);
  if (!headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  if (session?.accessToken && !headers.has("Authorization")) {
    headers.set("Authorization", `Bearer ${session.accessToken}`);
  }

  const response = await fetch(`${API_URL}${input}`, { ...init, headers }).catch(
    (error: unknown) => {
      if (init.signal?.aborted) throw error;
      throw new ApiError("NETWORK_ERROR");
    },
  );
  if (!response.ok) throw await readApiError(response);
  return response;
}
