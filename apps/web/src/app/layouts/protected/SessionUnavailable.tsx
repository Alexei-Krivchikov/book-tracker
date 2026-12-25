"use client";

export function SessionUnavailable({ message, retry }: { message: string; retry: string }) {
  return (
    <div className="flex flex-col items-start gap-3">
      <p role="alert">{message}</p>
      <button type="button" className="paper-button" onClick={() => window.location.reload()}>
        {retry}
      </button>
    </div>
  );
}
