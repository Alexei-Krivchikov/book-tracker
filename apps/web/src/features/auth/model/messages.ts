import type { Locale } from "@shared/config/locale";

const ru = {
  loginTitle: "Вход",
  registerTitle: "Регистрация",
  email: "Электронная почта",
  password: "Пароль",
  login: "Войти",
  register: "Зарегистрироваться",
  signingIn: "Входим…",
  registering: "Создаём аккаунт…",
  switchToRegister: "Нет аккаунта? Зарегистрироваться",
  switchToLogin: "Уже есть аккаунт? Войти",
  autoSignInFailed: "Аккаунт создан. Введите пароль, чтобы войти",
};

const en: typeof ru = {
  loginTitle: "Sign in",
  registerTitle: "Create an account",
  email: "Email",
  password: "Password",
  login: "Sign in",
  register: "Create account",
  signingIn: "Signing in…",
  registering: "Creating account…",
  switchToRegister: "No account? Create account",
  switchToLogin: "Already have an account? Sign in",
  autoSignInFailed: "Your account is ready. Enter your password to sign in",
};

export const authMessages = { ru, en } satisfies Record<Locale, typeof ru>;
