import type { Locale } from "@shared/config/locale";
import { ApiError } from "./api-error";

const messages = {
  ru: {
    BOOK_ALREADY_ADDED: "Книга уже добавлена",
    CATALOG_UNAVAILABLE: "Поиск временно недоступен",
    EMAIL_ALREADY_REGISTERED: "Этот email уже зарегистрирован",
    INVALID_CREDENTIALS: "Неверный email или пароль",
    NETWORK_ERROR: "Нет связи с сервером. Попробуйте ещё раз",
    API_UNAVAILABLE: "Нет связи с сервером. Попробуйте ещё раз",
    generic: "Что-то пошло не так. Попробуйте ещё раз",
    requestId: "Идентификатор запроса",
    retry: "Повторить",
    field: {
      INVALID_EMAIL: "Некорректный email",
      TOO_SHORT: "Минимум 6 символов",
      TOO_LONG: "Максимум 100 символов",
      INVALID_TYPE: "Введите текст",
      generic: "Проверьте значение поля",
    },
  },
  en: {
    BOOK_ALREADY_ADDED: "Book already added",
    CATALOG_UNAVAILABLE: "Search is temporarily unavailable",
    EMAIL_ALREADY_REGISTERED: "This email is already registered",
    INVALID_CREDENTIALS: "Incorrect email or password",
    NETWORK_ERROR: "Could not reach the server. Try again",
    API_UNAVAILABLE: "Could not reach the server. Try again",
    generic: "Something went wrong. Try again",
    requestId: "Request ID",
    retry: "Retry",
    field: {
      INVALID_EMAIL: "Enter a valid email address",
      TOO_SHORT: "Enter at least 6 characters",
      TOO_LONG: "Enter at most 100 characters",
      INVALID_TYPE: "Enter text",
      generic: "Check the value in this field",
    },
  },
} as const;

export function errorMessage(error: unknown, locale: Locale) {
  const copy = messages[locale];
  if (error instanceof ApiError) {
    switch (error.code) {
      case "BOOK_ALREADY_ADDED":
      case "EMAIL_ALREADY_REGISTERED":
      case "INVALID_CREDENTIALS":
      case "NETWORK_ERROR":
        return copy[error.code];
      case "CATALOG_UNAVAILABLE":
      case "API_UNAVAILABLE":
        return error.requestId
          ? `${copy[error.code]} (${copy.requestId}: ${error.requestId})`
          : copy[error.code];
    }

    if (error.requestId) return `${copy.generic} (${copy.requestId}: ${error.requestId})`;
  }

  return copy.generic;
}

export function fieldErrorMessage(code: string, locale: Locale) {
  const copy = messages[locale].field;
  switch (code) {
    case "INVALID_EMAIL":
    case "TOO_SHORT":
    case "TOO_LONG":
    case "INVALID_TYPE":
      return copy[code];
    default:
      return copy.generic;
  }
}

export function retryMessage(locale: Locale) {
  return messages[locale].retry;
}
