"use client";

import { useId, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { registerUser } from "@entities/user/api/registerUser";
import { ApiError } from "@shared/api/api-error";
import { resetReaderSession } from "@shared/api/clientFetch";
import { errorMessage, fieldErrorMessage } from "@shared/api/error-messages";
import { getLocalizedRoute, type Locale } from "@shared/config/locale";
import { returnPath } from "@shared/auth/session-paths";
import { notifyReaderSessionChanged } from "@shared/auth/session-events";
import { StableText } from "@shared/ui/stable-text/StableText";

import { signInWithPassword } from "../api/sign-in";
import { useAuthDraft } from "../model/AuthDraftProvider";
import { authMessages } from "../model/messages";
import styles from "./AuthForm.module.scss";

const titles = Object.values(authMessages).flatMap(({ loginTitle, registerTitle }) => [
  loginTitle,
  registerTitle,
]);
const modeLabels = Object.values(authMessages).flatMap(({ switchToRegister, switchToLogin }) => [
  switchToRegister,
  switchToLogin,
]);

const subscribeToHydration = () => () => {};
const clientIsReady = () => true;
const serverIsReady = () => false;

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
  const ready = useSyncExternalStore(subscribeToHydration, clientIsReady, serverIsReady);
  const {
    email,
    mode,
    setEmail,
    setMode,
    submitting: loading,
    startSubmission,
    finishSubmission,
  } = useAuthDraft();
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
    if (error instanceof ApiError && error.code === "EMAIL_ALREADY_REGISTERED") {
      setError("email", { type: "server", message: errorMessage(error, locale) });
      return;
    }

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
    if (!startSubmission()) return;
    setEmail(email);

    let accountCreated = false;
    try {
      if (!isLogin) {
        await registerUser({ email, password });
        accountCreated = true;
      }
      await signInWithPassword(email, password);
      resetReaderSession();
      notifyReaderSessionChanged();

      const route = getLocalizedRoute(window.location.pathname);
      if (route?.section === "login") {
        const next = new URLSearchParams(window.location.search).get("next");
        router.replace(returnPath(next, route.locale));
      } else {
        finishSubmission();
      }
    } catch (error) {
      if (accountCreated) {
        changeMode("login");
        const detail =
          error instanceof ApiError && error.requestId ? errorMessage(error, locale) : "";
        setError("root.server", {
          type: "server",
          message: [copy.autoSignInFailed, detail].filter(Boolean).join(" "),
        });
      } else {
        showError(error);
      }
      finishSubmission();
    }
  };

  const action = isLogin ? copy.login : copy.register;
  const waiting = isLogin ? copy.signingIn : copy.registering;

  return (
    <form
      method="post"
      onSubmit={(event) => void handleSubmit(onSubmit)(event)}
      noValidate
      className="flex flex-col gap-2"
    >
      <div className={styles.heading}>
        <h1>
          <StableText text={isLogin ? copy.loginTitle : copy.registerTitle} alternatives={titles} />
        </h1>
        <button
          type="button"
          className="paper-link text-start"
          onClick={() => changeMode(isLogin ? "register" : "login")}
          disabled={!ready || loading}
        >
          <StableText
            text={isLogin ? copy.switchToRegister : copy.switchToLogin}
            alternatives={modeLabels}
          />
        </button>
      </div>

      <div className="flex flex-col gap-0.5">
        <label htmlFor={`${id}-email`} className="mb-0.5 font-semibold">
          {copy.email}
        </label>
        <input
          id={`${id}-email`}
          className={`paper-field ${styles.field}`}
          type="email"
          autoComplete="email"
          disabled={!ready}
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
          disabled={!ready}
          readOnly={loading}
          aria-invalid={Boolean(errors.password)}
          aria-describedby={errors.password ? `${id}-password-error` : undefined}
          {...register("password")}
        />
        <p id={`${id}-password-error`} className={styles.fieldError}>
          {errors.password && <span role="alert">{errors.password.message}</span>}
        </p>
      </div>

      <button
        type="submit"
        className={`paper-button paper-button-primary ${styles.submit}`}
        disabled={!ready || loading}
      >
        <span aria-live="polite">{loading ? waiting : action}</span>
      </button>
      <p className={styles.formError}>
        {errors.root?.server && <span role="alert">{errors.root.server.message}</span>}
      </p>
    </form>
  );
};
