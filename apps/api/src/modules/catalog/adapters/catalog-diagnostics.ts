export type CatalogName = "google_books" | "open_library";

export type CatalogFailureType =
  "http" | "timeout" | "network" | "invalid_response" | "unknown";

export interface CatalogAttemptLog {
  catalog: CatalogName;
  outcome: "success" | "failure";
  durationMs: number;
  resultCount: number;
  httpStatus?: number;
  failureType?: CatalogFailureType;
}

export function formatCatalogAttempt(attempt: CatalogAttemptLog): string {
  return JSON.stringify({ event: "catalog_attempt", ...attempt });
}

export class InvalidCatalogResponseError extends Error {
  constructor() {
    super("Invalid catalog response");
    this.name = "InvalidCatalogResponseError";
  }
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return typeof value === "object" && value !== null
    ? (value as Record<string, unknown>)
    : undefined;
}

const NETWORK_ERROR_CODES = new Set([
  "ECONNREFUSED",
  "ECONNRESET",
  "ENOTFOUND",
  "EAI_AGAIN",
  "EHOSTUNREACH",
  "ENETUNREACH",
  "EPIPE",
  "ERR_NETWORK",
]);

export function classifyCatalogError(error: unknown): {
  failureType: CatalogFailureType;
  httpStatus?: number;
} {
  if (error instanceof InvalidCatalogResponseError) {
    return { failureType: "invalid_response" };
  }

  const record = asRecord(error);
  if (!record) {
    return { failureType: "unknown" };
  }

  const code = typeof record.code === "string" ? record.code : undefined;
  if (
    code === "ECONNABORTED" ||
    code === "ETIMEDOUT" ||
    record.name === "TimeoutError"
  ) {
    return { failureType: "timeout" };
  }

  const response = asRecord(record.response);
  const config = asRecord(record.config);
  const status =
    response && typeof response.status === "number"
      ? response.status
      : undefined;

  // Axios can surface a timed-out request whose response headers arrived as a
  // 2xx response with an aborted stream instead of an explicit timeout code.
  if (
    status !== undefined &&
    status >= 200 &&
    status < 300 &&
    config &&
    typeof config.timeout === "number" &&
    config.timeout > 0
  ) {
    return { failureType: "timeout" };
  }

  if (status !== undefined) {
    return { failureType: "http", httpStatus: status };
  }

  if (
    record.isAxiosError === true ||
    (code !== undefined && NETWORK_ERROR_CODES.has(code))
  ) {
    return { failureType: "network" };
  }

  return { failureType: "unknown" };
}
