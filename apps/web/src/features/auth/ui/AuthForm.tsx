"use client";

import { useId, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { registerUser } from "@entities/user/api/registerUser";
import { ApiError } from "@shared/api/api-error";
import { errorMessage, fieldErrorMessage } from "@shared/api/error-messages";
import { localizedPath, type Locale } from "@shared/config/locale";
import { readSignInError } from "@shared/auth/sign-in-error";

import { useAuthDraft } from "../model/AuthDraftProvider";
import { authMessages } from "../model/messages";
import styles from "./AuthForm.module.scss";

function authSchema(locale: Locale) {
  return z.object({
    email: z.email(fieldErrorMessage("INVALID_EMAIL", locale)),
    password: z
      .string()
      .min(6, fieldErrorMessage("TOO_SHORT", locale))
      .max(100, fieldErrorMessage("TOO_LONG", locale)),
  });
}

type AuthFormValues = z.infer<ReturnType<typeof authSchema>>;

export const AuthForm = ({ locale }: { locale: Locale }) => {
  const router = useRouter();
  const id = useId();
  const submission = useRef(false);
  const [loading, setLoading] = useState(false);
  const { email, mode, setEmail, setMode } = useAuthDraft();
  const copy = authMessages[locale];
  const isLogin = mode === "login";

  const {
    register,
    handleSubmit,
    setError,
    resetField,
    formState: { errors },
    clearErrors,
  } = useForm<AuthFormValues>({
    resolver: zodResolver(authSchema(locale)),
    defaultValues: { email, password: "" },
  });

  function changeMode(nextMode: typeof mode) {
    setMode(nextMode);
    resetField("password");
    clearErrors();
  }

  function showError(error: unknown) {
    let hasFieldError = false;
    if (error instanceof ApiError && error.code === "VALIDATION_FAILED") {
      for (const name of ["email", "password"] as const) {
        const problem = error.fields.find(({ field }) => field === name);
        if (!problem) continue;
        setError(name, { type: "server", message: fieldErrorMessage(problem.code, locale) });
        hasFieldError = true;
      }
    }

    if (!hasFieldError) {
      setError("root.server", { type: "server", message: errorMessage(error, locale) });
    }
  }

  const onSubmit = async ({ email, password }: AuthFormValues) => {
    if (submission.current) return;
    submission.current = true;
    setLoading(true);
    setEmail(email);

    let accountCreated = false;
    try {
      if (!isLogin) {
        await registerUser({ email, password });
        accountCreated = true;
      }
      const result = await signIn("credentials", { email, password, redirect: false });
      if (!result?.ok || result.error) {
        throw result?.error === "CredentialsSignin"
          ? readSignInError(result.code)
          : new Error("Sign-in failed");
      }

      router.replace(localizedPath(locale, "books"));
    } catch (error) {
      if (accountCreated) {
        changeMode("login");
        setError("root.server", { type: "server", message: copy.autoSignInFailed });
      } else {
        showError(error);
      }
      submission.current = false;
      setLoading(false);
    }
  };

  const action = isLogin ? copy.login : copy.register;
  const waiting = isLogin ? copy.signingIn : copy.registering;

  return (
    <form
      onSubmit={(event) => void handleSubmit(onSubmit)(event)}
      noValidate
      className="flex flex-col gap-2"
    >
      <h1 className="mb-1 font-[family-name:var(--paper-display)] text-3xl font-bold">
        {isLogin ? copy.loginTitle : copy.registerTitle}
      </h1>

      <div className="flex flex-col gap-0.5">
        <label htmlFor={`${id}-email`} className="mb-0.5 font-semibold">
          {copy.email}
        </label>
        <input
          id={`${id}-email`}
          className={`paper-field ${styles.field}`}
          type="email"
          autoComplete="email"
          readOnly={loading}
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? `${id}-email-error` : undefined}
          {...register("email", { onChange: (event) => setEmail(event.target.value) })}
        />
        <p id={`${id}-email-error`} className={styles.fieldError}>
          {errors.email && <span role="alert">{errors.email.message}</span>}
        </p>
      </div>

      <div className="flex flex-col gap-0.5">
        <label htmlFor={`${id}-password`} className="mb-0.5 font-semibold">
          {copy.password}
        </label>
        <input
          id={`${id}-password`}
          className={`paper-field ${styles.field}`}
          type="password"
          autoComplete={isLogin ? "current-password" : "new-password"}
          readOnly={loading}
          aria-invalid={Boolean(errors.password)}
          aria-describedby={errors.password ? `${id}-password-error` : undefined}
          {...register("password")}
        />
        <p id={`${id}-password-error`} className={styles.fieldError}>
          {errors.password && <span role="alert">{errors.password.message}</span>}
        </p>
      </div>

      <div className={`flex flex-col gap-1 ${styles.actions}`}>
        <button type="submit" className="paper-button paper-button-primary" disabled={loading}>
          <span aria-live="polite">{loading ? waiting : action}</span>
        </button>
        <button
          type="button"
          className="paper-link justify-center text-center"
          onClick={() => changeMode(isLogin ? "register" : "login")}
          disabled={loading}
        >
          {isLogin ? copy.switchToRegister : copy.switchToLogin}
        </button>
      </div>
      <p className={styles.formError}>
        {errors.root?.server && <span role="alert">{errors.root.server.message}</span>}
      </p>
    </form>
  );
};
