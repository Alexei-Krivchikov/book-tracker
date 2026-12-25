import { randomUUID } from "node:crypto";
import { readApiError } from "./api-error";

const apiOrigin =
  process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:38471";

export function problem(status: number, code: string, title: string, requestId = randomUUID()) {
  return Response.json(
    { type: "about:blank", title, status, code, requestId },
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
    return response;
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
  if (response.status === 401) return { state: "ended" } as const;
  const error = await readApiError(response);
  return { state: "unavailable", requestId: error.requestId } as const;
}

export function sessionHeaders(token: string) {
  return { "x-web-session": token };
}
