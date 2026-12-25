import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { DemoShelfCoverPreview } from "@modules/demo";
import { AuthForm } from "@features/auth/ui/AuthForm";
import { SessionUnavailable } from "@features/auth/ui/SessionUnavailable";
import { StableText } from "@shared/ui/stable-text/StableText";
import { localizedPath, otherLocale, type Locale } from "@shared/config/locale";

import styles from "./LoginPage.module.scss";

const messages = {
  ru: {
    title: "Личная библиотека",
    description: "Сохраняйте книги и отмечайте, что уже прочитали.",
    demo: "Открыть демо",
  },
  en: {
    title: "Your own library",
    description: "Save books and keep track of what you’ve read.",
    demo: "Open demo",
  },
} satisfies Record<Locale, { title: string; description: string; demo: string }>;

export const LoginPage = ({
  locale,
  unavailable,
}: {
  locale: Locale;
  unavailable: string | null;
}) => {
  const copy = messages[locale];
  const alternateCopy = messages[otherLocale(locale)];
  const demo = localizedPath(locale, "demo");

  return (
    <main className="showcase-width flex-1">
      <div className={`${styles.spread} paper-panel`}>
        <aside className={styles.library} aria-labelledby="login-library-heading">
          <h2 id="login-library-heading">
            <StableText text={copy.title} alternatives={[alternateCopy.title]} />
          </h2>
          <p>
            <StableText text={copy.description} alternatives={[alternateCopy.description]} />
          </p>
          <div className={styles.covers} aria-hidden="true">
            <DemoShelfCoverPreview locale={locale} />
          </div>
          <Link className="paper-link gap-1.5" href={demo}>
            <StableText text={copy.demo} alternatives={[alternateCopy.demo]} />
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </aside>
        <div className={styles.auth}>
          {unavailable === null ? (
            <AuthForm key={locale} locale={locale} />
          ) : (
            <SessionUnavailable locale={locale} requestId={unavailable} />
          )}
          <Link className={`paper-link gap-1.5 ${styles.mobileDemo}`} href={demo}>
            <StableText text={copy.demo} alternatives={[alternateCopy.demo]} />
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </main>
  );
};
