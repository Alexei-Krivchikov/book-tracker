import { randomUUID } from "node:crypto";
import { readApiError } from "./api-error";

const apiOrigin =
  process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:38471";

export const sessionUnavailableHeader = "x-book-tracker-session-unavailable";

export function problem(status: number, code: string, title: string, requestId = randomUUID()) {
  return Response.json(
    {
      type: `/problems/${code.toLowerCase().replaceAll("_", "-")}`,
      title,
      status,
      code,
      requestId,
    },
    {
      status,
      headers: { "Content-Type": "application/problem+json", "Cache-Control": "no-store" },
    },
  );
}

export function apiUnavailable() {
  const requestId = randomUUID();
  console.warn({ requestId, status: 502, code: "API_UNAVAILABLE" });
  return problem(502, "API_UNAVAILABLE", "API unavailable", requestId);
}

export async function serverApi(path: string, init?: RequestInit) {
  try {
    const response = await fetch(new URL(path, apiOrigin), {
      ...init,
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(15_000),
    });
    if (
      response.status >= 500 &&
      !response.headers.get("content-type")?.includes("application/problem+json")
    ) {
      return apiUnavailable();
    }
    const body = response.body ? await response.arrayBuffer() : null;
    return new Response(body, { status: response.status, headers: response.headers });
  } catch {
    return apiUnavailable();
  }
}

export function apiResponse(response: Response) {
  const headers = new Headers({ "Cache-Control": "no-store" });
  const contentType = response.headers.get("content-type");
  if (contentType) headers.set("Content-Type", contentType);
  return new Response(response.body, { status: response.status, headers });
}

export async function sessionStatus(token: string) {
  const response = await serverApi("/auth/web-session", { headers: sessionHeaders(token) });
  if (response.ok) return { state: "active" } as const;
  const error = await readApiError(response);
  if (isSessionEnded(error)) return { state: "ended" } as const;
  const { requestId } = error.requestId ? error : await readApiError(apiUnavailable());
  return { state: "unavailable", requestId } as const;
}

export function isSessionEnded(error: { status?: number; code: string }) {
  return error.status === 401 && error.code === "WEB_SESSION_ENDED";
}

export function sessionHeaders(token: string) {
  return { "x-web-session": token };
}
