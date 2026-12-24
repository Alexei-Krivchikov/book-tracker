"use client";

import type { Locale } from "@shared/config/locale";
import { useDemoShelf } from "../model/DemoShelfProvider";
import { DemoSearch } from "./DemoSearch";
import { DemoShelf } from "./DemoShelf";

export function DemoExperience({ locale }: { locale: Locale }) {
  const { screen } = useDemoShelf();
  return screen === "search" ? <DemoSearch locale={locale} /> : <DemoShelf locale={locale} />;
}
