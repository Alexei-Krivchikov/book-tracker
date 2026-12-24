"use client";

import { createContext, useContext, useRef, useState, type ReactNode } from "react";

type Mode = "login" | "register";

type AuthDraft = {
  email: string;
  mode: Mode;
  setEmail: (email: string) => void;
  setMode: (mode: Mode) => void;
  submitting: boolean;
  startSubmission: () => boolean;
  finishSubmission: () => void;
};

const AuthDraftContext = createContext<AuthDraft | null>(null);

export function AuthDraftProvider({ children }: { children: ReactNode }) {
  const [email, setEmail] = useState("");
  const [mode, setMode] = useState<Mode>("login");
  const [submitting, setSubmitting] = useState(false);
  const submission = useRef(false);

  function startSubmission() {
    if (submission.current) return false;
    submission.current = true;
    setSubmitting(true);
    return true;
  }

  function finishSubmission() {
    submission.current = false;
    setSubmitting(false);
  }

  return (
    <AuthDraftContext.Provider
      value={{ email, mode, setEmail, setMode, submitting, startSubmission, finishSubmission }}
    >
      {children}
    </AuthDraftContext.Provider>
  );
}

export function useAuthSubmissionPending() {
  return useContext(AuthDraftContext)?.submitting ?? false;
}

export function useAuthDraft() {
  const draft = useContext(AuthDraftContext);
  if (!draft) throw new Error("AuthDraftProvider is required");
  return draft;
}
