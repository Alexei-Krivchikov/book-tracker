import { ApiError } from "@shared/api/api-error";

const apiErrorCode = "auth-api";
const requestIdPattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

export function signInApiCode(requestId?: string) {
  return requestId && requestIdPattern.test(requestId)
    ? `${apiErrorCode}:${requestId}`
    : apiErrorCode;
}

export function readSignInError(code?: string) {
  if (!code || code === "credentials") return new ApiError("INVALID_CREDENTIALS");

  const prefix = `${apiErrorCode}:`;
  const requestId = code.startsWith(prefix) ? code.slice(prefix.length) : "";
  return new ApiError(
    "INTERNAL_ERROR",
    undefined,
    requestIdPattern.test(requestId) ? requestId : undefined,
  );
}
