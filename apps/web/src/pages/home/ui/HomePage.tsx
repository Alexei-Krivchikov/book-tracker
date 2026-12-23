import { redirect } from "next/navigation";

import { defaultLocale, showcasePath } from "@shared/config/locale";

export function HomePage() {
  redirect(showcasePath(defaultLocale, "home"));
}
