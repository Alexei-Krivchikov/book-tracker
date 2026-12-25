"use client";

import { ApiError } from "@shared/api/api-error";
import { errorMessage, retryMessage } from "@shared/api/error-messages";
import type { Locale } from "@shared/config/locale";

export function SessionUnavailable({ locale, requestId }: { locale: Locale; requestId: string }) {
  const message = errorMessage(new ApiError("API_UNAVAILABLE", 502, requestId), locale);
  return (
    <div className="flex flex-col items-start gap-3">
      <p role="alert">{message}</p>
      <button type="button" className="paper-button" onClick={() => window.location.reload()}>
        {retryMessage(locale)}
      </button>
    </div>
  );
}
