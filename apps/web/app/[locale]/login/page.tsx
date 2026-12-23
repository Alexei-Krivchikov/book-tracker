import Link from "next/link";
import { notFound } from "next/navigation";

import { isLocale, showcasePath, type Locale } from "@shared/config/locale";

type Props = { params: Promise<{ locale: string }> };

const messages = {
  ru: { title: "Вход в разработке", backToDemo: "Вернуться к демо" },
  en: { title: "Sign-in is in development", backToDemo: "Back to demo" },
} satisfies Record<Locale, { title: string; backToDemo: string }>;

export async function generateMetadata({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return { title: messages[locale].title, robots: { index: false, follow: false } };
}

export default async function LocalizedLogin({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const copy = messages[locale];

  return (
    <main className="showcase-width py-12 sm:py-16">
      <h1 className="paper-heading">{copy.title}</h1>
      <Link href={showcasePath(locale, "demo")} className="paper-button paper-button-primary mt-4">
        {copy.backToDemo}
      </Link>
    </main>
  );
}
