const secure = process.env.NODE_ENV === "production";

export const sessionCookie = secure ? "__Host-book-tracker-session" : "book-tracker-session";

export const sessionCookieOptions = {
  httpOnly: true,
  secure,
  sameSite: "lax",
  path: "/",
} as const;
