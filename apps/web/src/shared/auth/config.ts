import { CredentialsSignin, type NextAuthConfig } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import type { JWT } from "next-auth/jwt";
import { readApiError } from "@shared/api/api-error";
import type { paths } from "@shared/api/openapi.generated";
import { API_URL } from "@shared/config/api";
import { signInApiCode } from "./sign-in-error";

type Login = paths["/auth/login"]["post"];
type LoginRequest = Login["requestBody"]["content"]["application/json"];
type LoginResponse = Login["responses"][201]["content"]["application/json"];

type Refresh = paths["/auth/refresh"]["post"];
type RefreshRequest = Refresh["requestBody"]["content"]["application/json"];
type RefreshResponse = Refresh["responses"][201]["content"]["application/json"];

async function refreshAccessToken(token: JWT): Promise<JWT> {
  try {
    const { refreshToken } = token;
    if (typeof refreshToken !== "string") throw new Error("Missing refresh token");

    const response = await fetch(`${API_URL}/auth/refresh`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ refreshToken } satisfies RefreshRequest),
    });

    const data: RefreshResponse = await response.json();

    if (!response.ok) {
      return {
        ...token,
        error: "RefreshAccessTokenError",
        accessToken: undefined,
        refreshToken: undefined,
      };
    }

    return {
      ...token,
      accessToken: data.accessToken,
      accessTokenExpires: Date.now() + 60 * 60 * 1000,
      error: undefined,
    };
  } catch {
    return {
      ...token,
      error: "RefreshAccessTokenError",
      accessToken: undefined,
      refreshToken: undefined,
    };
  }
}

export const authConfig = {
  secret: process.env.AUTH_SECRET,

  providers: [
    Credentials({
      credentials: {
        email: {},
        password: {},
      },

      async authorize(credentials) {
        const { email, password } = credentials;
        if (typeof email !== "string" || typeof password !== "string") return null;

        const res = await fetch(`${API_URL}/auth/login`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password } satisfies LoginRequest),
        });

        if (res.status === 401) return null;
        if (!res.ok) {
          const problem = await readApiError(res);
          const failure = new CredentialsSignin();
          failure.code = signInApiCode(problem.requestId);
          throw failure;
        }

        const data: LoginResponse = await res.json();

        return {
          id: data.user.id,
          email: data.user.email,
          accessToken: data.accessToken,
          refreshToken: data.refreshToken,
        };
      },
    }),
  ],

  pages: {
    signIn: "/login",
  },

  session: {
    strategy: "jwt",
  },

  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.user = {
          id: user.id,
          email: user.email,
        };

        token.accessToken = user.accessToken;
        token.refreshToken = user.refreshToken;
        token.accessTokenExpires = Date.now() + 60 * 60 * 1000;

        return token;
      }

      if (token.error === "RefreshAccessTokenError") {
        return token;
      }

      if (typeof token.accessTokenExpires === "number" && Date.now() > token.accessTokenExpires) {
        return refreshAccessToken(token);
      }

      return token;
    },

    async session({ session, token }) {
      session.user = {
        ...session.user,
        ...token.user,
      };

      session.accessToken = token.accessToken;
      session.error = token.error;

      return session;
    },

    authorized({ auth, request }) {
      const isLoggedIn = !!auth?.user;
      const isPublicRoute = request.nextUrl.pathname.startsWith("/login");

      if (isPublicRoute) {
        return !isLoggedIn;
      }

      return isLoggedIn;
    },
  },
} satisfies NextAuthConfig;
