"use server";

import { CredentialsSignin } from "next-auth";

import { signIn } from "@shared/auth/auth";

type SignInResult = { ok: true } | { ok: false; code?: string };

export async function signInWithPassword(email: string, password: string): Promise<SignInResult> {
  try {
    await signIn("credentials", { email, password, redirect: false, redirectTo: "/" });
    return { ok: true };
  } catch (error) {
    if (error instanceof CredentialsSignin) return { ok: false, code: error.code };
    return { ok: false };
  }
}
