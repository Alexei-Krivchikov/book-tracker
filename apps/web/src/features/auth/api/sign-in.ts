import { clientFetch } from "@shared/api/clientFetch";
import type { paths } from "@shared/api/openapi.generated";

type Credentials = paths["/auth/web-session"]["post"]["requestBody"]["content"]["application/json"];

export async function signInWithPassword(email: string, password: string) {
  await clientFetch(
    "/auth/web-session",
    {
      method: "POST",
      body: JSON.stringify({ email, password } satisfies Credentials),
    },
    { reader: false },
  );
}
