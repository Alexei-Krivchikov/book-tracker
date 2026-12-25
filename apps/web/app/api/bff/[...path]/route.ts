import { NextResponse, type NextRequest } from "next/server";
import {
  apiResponse,
  apiUnavailable,
  isSessionEnded,
  problem,
  serverApi,
  sessionHeaders,
} from "@shared/api/server-api";
import { readApiError } from "@shared/api/api-error";
import type { components, paths } from "@shared/api/openapi.generated";
import { sessionCookie, sessionCookieOptions } from "@shared/auth/session-cookie";

type CreatedSession =
  paths["/auth/web-session"]["post"]["responses"][201]["content"]["application/json"];
type Reader = components["schemas"]["WebSessionReaderDto"];
type Context = { params: Promise<{ path: string[] }> };

function isAllowed(path: string, method: string) {
  if (path === "/auth/register") return method === "POST";
  if (path === "/auth/web-session") return ["GET", "POST", "DELETE"].includes(method);
  if (path === "/books/search") return method === "GET";
  if (path === "/user-books") return method === "GET" || method === "POST";
  return /^\/user-books\/[0-9a-f-]{36}$/i.test(path) && (method === "PATCH" || method === "DELETE");
}

async function handle(request: NextRequest, { params }: Context) {
  const path = "/" + (await params).path.join("/");
  const { method, nextUrl } = request;
  if (!isAllowed(path, method)) return problem(404, "NOT_FOUND", "Not found");

  if (method !== "GET") {
    const protocol = process.env.NODE_ENV === "production" ? "https" : "http";
    const origin = process.env.WEB_ORIGIN ?? `${protocol}://${request.headers.get("host")}`;
    if (request.headers.get("origin") !== origin) {
      return problem(403, "ORIGIN_MISMATCH", "Origin does not match");
    }
  }

  const sessionRoute = path === "/auth/web-session";
  const createsSession = sessionRoute && method === "POST";
  const endsSession = sessionRoute && method === "DELETE";
  const publicRequest = createsSession || path === "/auth/register";
  const token = request.cookies.get(sessionCookie)?.value;
  if (!publicRequest && !endsSession && !token) {
    return problem(401, "WEB_SESSION_ENDED", "Web session ended");
  }

  const headers = new Headers(!publicRequest && token ? sessionHeaders(token) : undefined);
  let body: string | undefined;
  if (method === "POST" || method === "PATCH") {
    const contentType = request.headers.get("content-type")?.split(";")[0];
    if (contentType !== "application/json") {
      return problem(415, "UNSUPPORTED_MEDIA_TYPE", "Expected application/json");
    }
    headers.set("Content-Type", contentType);
    body = await request.text();
  }

  const response =
    endsSession && !token
      ? new Response(null, { status: 204 })
      : await serverApi(path + nextUrl.search, { method, headers, body });

  if (createsSession && response.ok) {
    const session: CreatedSession | null = await response.json().catch(() => null);
    if (
      !session?.token ||
      !session.user?.id ||
      !session.user.email ||
      !Number.isFinite(Date.parse(session.expiresAt))
    ) {
      return apiUnavailable();
    }
    const result = NextResponse.json<Reader>(
      { id: session.user.id, email: session.user.email },
      {
        status: 201,
        headers: { "Cache-Control": "no-store" },
      },
    );
    result.cookies.set(sessionCookie, session.token, {
      ...sessionCookieOptions,
      expires: new Date(session.expiresAt),
    });
    return result;
  }
  if (endsSession && response.status === 401) {
    const error = await readApiError(response.clone());
    if (!isSessionEnded(error)) return error.requestId ? apiResponse(response) : apiUnavailable();
  }
  if (endsSession && (response.status === 204 || response.status === 401)) {
    const result = new NextResponse(null, {
      status: 204,
      headers: { "Cache-Control": "no-store" },
    });
    result.cookies.set(sessionCookie, "", { ...sessionCookieOptions, maxAge: 0 });
    return result;
  }
  return apiResponse(response);
}

export { handle as GET, handle as POST, handle as PATCH, handle as DELETE };
