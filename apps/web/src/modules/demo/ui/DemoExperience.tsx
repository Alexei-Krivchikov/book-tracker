"use client";

import type { Locale } from "@shared/config/locale";
import { useDemoShelf } from "../model/DemoShelfProvider";
import { DemoSearch } from "./DemoSearch";
import { DemoShelf } from "./DemoShelf";
import { DemoStats } from "./DemoStats";

export function DemoExperience({ locale }: { locale: Locale }) {
  const { screen } = useDemoShelf();
  if (screen === "search") return <DemoSearch locale={locale} />;
  if (screen === "stats") return <DemoStats locale={locale} />;
  return <DemoShelf locale={locale} />;
}
