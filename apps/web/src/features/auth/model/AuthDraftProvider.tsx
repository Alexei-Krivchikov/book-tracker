"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

type Mode = "login" | "register";

type AuthDraft = {
  email: string;
  mode: Mode;
  setEmail: (email: string) => void;
  setMode: (mode: Mode) => void;
};

const AuthDraftContext = createContext<AuthDraft | null>(null);

export function AuthDraftProvider({ children }: { children: ReactNode }) {
  const [email, setEmail] = useState("");
  const [mode, setMode] = useState<Mode>("login");

  return (
    <AuthDraftContext.Provider value={{ email, mode, setEmail, setMode }}>
      {children}
    </AuthDraftContext.Provider>
  );
}

export function useAuthDraft() {
  const draft = useContext(AuthDraftContext);
  if (!draft) throw new Error("AuthDraftProvider is required");
  return draft;
}
