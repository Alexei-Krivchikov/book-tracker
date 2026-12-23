"use client";

import { useId, useState } from "react";
import { useRouter } from "next/navigation";
import { signIn } from "next-auth/react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Input } from "@shared/ui/input";
import { Button } from "@shared/ui/button";
import { registerUser } from "@entities/user/api/registerUser";
import { ApiError } from "@shared/api/api-error";
import { errorMessage, fieldErrorMessage } from "@shared/api/error-messages";
import { defaultLocale, type Locale } from "@shared/config/locale";
import { readSignInError } from "@shared/auth/sign-in-error";

type Mode = "login" | "register";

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

export const AuthForm = ({ locale = defaultLocale }: { locale?: Locale }) => {
  const router = useRouter();
  const fieldErrorId = useId();
  const [mode, setMode] = useState<Mode>("login");
  const [loading, setLoading] = useState(false);

  const isLogin = mode === "login";

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
    clearErrors,
  } = useForm<AuthFormValues>({
    resolver: zodResolver(authSchema(locale)),
    defaultValues: {
      email: "",
      password: "",
    },
  });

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
    setLoading(true);
    try {
      if (!isLogin) await registerUser({ email, password });
      const result = await signIn("credentials", { email, password, redirect: false });

      if (result?.error) {
        showError(result.error === "CredentialsSignin" ? readSignInError(result.code) : undefined);
        return;
      }

      router.replace("/books");
    } catch (error) {
      showError(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4 w-[340px]">
      <div className="text-lg font-semibold">{isLogin ? "Вход" : "Регистрация"}</div>

      <div className="flex flex-col gap-1">
        <Input
          placeholder="Почта"
          aria-invalid={Boolean(errors.email)}
          aria-describedby={errors.email ? `${fieldErrorId}-email` : undefined}
          {...register("email")}
        />

        {errors.email && (
          <div id={`${fieldErrorId}-email`} role="alert" className="text-sm text-red-500">
            {errors.email.message}
          </div>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <Input
          type="password"
          placeholder="Пароль"
          aria-invalid={Boolean(errors.password)}
          aria-describedby={errors.password ? `${fieldErrorId}-password` : undefined}
          {...register("password")}
        />

        {errors.password && (
          <div id={`${fieldErrorId}-password`} role="alert" className="text-sm text-red-500">
            {errors.password.message}
          </div>
        )}
      </div>

      {errors.root?.server && (
        <div role="alert" className="text-sm text-red-500">
          {errors.root.server.message}
        </div>
      )}

      <Button type="submit" disabled={loading}>
        {loading
          ? isLogin
            ? "Входим..."
            : "Создаём аккаунт..."
          : isLogin
            ? "Войти"
            : "Зарегистрироваться"}
      </Button>

      <button
        type="button"
        onClick={() => {
          setMode(isLogin ? "register" : "login");
          clearErrors();
        }}
        className="text-sm text-muted-foreground hover:text-foreground transition"
      >
        {isLogin ? "Нет аккаунта? Зарегистрироваться" : "Уже есть аккаунт? Войти"}
      </button>
    </form>
  );
};
