"use client";

import { useEffect, useLayoutEffect, useRef } from "react";

import { otherLocale, type Locale } from "@shared/config/locale";
import { LocalizedText } from "@shared/i18n/LocalizedText";
import { finishMotionOnReducedMotion, play } from "../model/animation";
import { useDemoShelf } from "../model/DemoShelfProvider";
import { searchMessages } from "../model/search-messages";
import { DemoHeader } from "./DemoHeader";
import { DemoSearch } from "./DemoSearch";
import { DemoShelf } from "./DemoShelf";
import { DemoStats } from "./DemoStats";
import styles from "./demo.module.scss";

export function DemoExperience({ locale }: { locale: Locale }) {
  const { screen } = useDemoShelf();
  const rootRef = useRef<HTMLDivElement>(null);
  const previousScreen = useRef(screen);
  const previousLocale = useRef(locale);
  const initial = useRef(true);
  const copy = searchMessages[locale];
  const alternate = searchMessages[otherLocale(locale)];

  useEffect(() => finishMotionOnReducedMotion(), []);

  useLayoutEffect(() => {
    const main = rootRef.current?.querySelector("main");
    if (initial.current) {
      initial.current = false;
      play(main, { opacity: [0.4, 1], transform: ["translateY(8px)", "none"] }, 240);
      return;
    }
    if (previousScreen.current === screen) return;
    previousScreen.current = screen;
    play(main, { opacity: [0.4, 1], transform: ["translateY(8px)", "none"] }, 240);
    window.scrollTo(0, 0);
  }, [screen]);

  useLayoutEffect(() => {
    if (previousLocale.current === locale) return;
    previousLocale.current = locale;
    const root = rootRef.current;
    if (!root) return;
    root.querySelectorAll("main, nav").forEach((element) => {
      play(element, { opacity: [0.65, 1] }, 250);
    });
  }, [locale]);

  return (
    <div ref={rootRef} className={styles.page}>
      <DemoHeader locale={locale} />
      <main className={`showcase-width ${styles.main}`}>
        <div className={styles.label}>
          <LocalizedText text={copy.sample} alternate={alternate.sample} />
        </div>
        {screen === "search" && <DemoSearch locale={locale} />}
        {screen === "stats" && <DemoStats locale={locale} />}
        {screen === "shelf" && <DemoShelf locale={locale} />}
      </main>
    </div>
  );
}
