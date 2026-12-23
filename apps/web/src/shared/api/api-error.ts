import type { components } from "./openapi.generated";

type FieldProblem = components["schemas"]["FieldProblemDto"];

export class ApiError extends Error {
  constructor(
    readonly code: string,
    readonly status?: number,
    readonly requestId?: string,
    readonly fields: FieldProblem[] = [],
  ) {
    super(code);
    this.name = "ApiError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isFieldProblem(value: unknown): value is FieldProblem {
  return isRecord(value) && typeof value.field === "string" && typeof value.code === "string";
}

const legacyValidationRules = {
  "must be an email": "INVALID_EMAIL",
  "must be a string": "INVALID_TYPE",
  "must be longer than or equal to ": "TOO_SHORT",
  "must be shorter than or equal to ": "TOO_LONG",
};

function legacyFields(messages: unknown[]): FieldProblem[] {
  return messages.flatMap((message) => {
    if (typeof message !== "string") return [];

    const [field, ...words] = message.split(" ");
    const rule = words.join(" ");
    const match = Object.entries(legacyValidationRules).find(([text]) => rule.startsWith(text));
    return match ? [{ field, code: match[1] }] : [];
  });
}

export async function readApiError(response: Response): Promise<ApiError> {
  const body: unknown = await response.json().catch(() => undefined);

  if (isRecord(body)) {
    if (typeof body.code === "string") {
      const requestId = typeof body.requestId === "string" ? body.requestId : undefined;
      const fields = Array.isArray(body.errors) ? body.errors.filter(isFieldProblem) : [];
      return new ApiError(body.code, response.status, requestId, fields);
    }

    if (response.status === 400 && body.message === "Книга уже добавлена") {
      return new ApiError("BOOK_ALREADY_ADDED", response.status);
    }
    if (response.status === 400 && Array.isArray(body.message)) {
      return new ApiError(
        "VALIDATION_FAILED",
        response.status,
        undefined,
        legacyFields(body.message),
      );
    }
  }

  return new ApiError(
    response.status === 502 ? "CATALOG_UNAVAILABLE" : `HTTP_${response.status}`,
    response.status,
  );
}
