import { clientFetch } from "@shared/api/clientFetch";
import type { paths } from "@shared/api/openapi.generated";

type Register = paths["/auth/register"]["post"];
type RegisterRequest = Register["requestBody"]["content"]["application/json"];
type RegisterResponse = Register["responses"][201]["content"]["application/json"];

export async function registerUser(credentials: { email: string; password: string }) {
  const res = await clientFetch(
    "/auth/register",
    {
      method: "POST",
      body: JSON.stringify(credentials satisfies RegisterRequest),
    },
    { reader: false },
  );

  const user: RegisterResponse = await res.json();
  return user;
}
