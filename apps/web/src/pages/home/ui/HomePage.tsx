import { redirect } from "next/navigation";

import { defaultLocale, localizedPath } from "@shared/config/locale";

export function HomePage() {
  redirect(localizedPath(defaultLocale, "home"));
}
