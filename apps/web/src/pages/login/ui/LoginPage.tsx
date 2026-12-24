import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { AuthForm } from "@features/auth/ui/AuthForm";
import { StableAuthText } from "@features/auth/ui/StableAuthText";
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

export const LoginPage = ({ locale }: { locale: Locale }) => {
  const copy = messages[locale];
  const alternateCopy = messages[otherLocale(locale)];
  const demo = localizedPath(locale, "demo");

  return (
    <main className="showcase-width flex-1">
      <div className={styles.spread}>
        <aside className={styles.library} aria-labelledby="login-library-heading">
          <h2 id="login-library-heading">
            <StableAuthText text={copy.title} alternatives={[alternateCopy.title]} />
          </h2>
          <p>
            <StableAuthText text={copy.description} alternatives={[alternateCopy.description]} />
          </p>
          <div className={styles.shelf} aria-hidden="true">
            <span />
            <span />
            <span />
            <span />
            <span />
          </div>
          <Link className="paper-link gap-1.5" href={demo}>
            <StableAuthText text={copy.demo} alternatives={[alternateCopy.demo]} />
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </aside>
        <div className={styles.auth}>
          <AuthForm key={locale} locale={locale} />
          <Link className={`paper-link gap-1.5 ${styles.mobileDemo}`} href={demo}>
            <StableAuthText text={copy.demo} alternatives={[alternateCopy.demo]} />
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </main>
  );
};
