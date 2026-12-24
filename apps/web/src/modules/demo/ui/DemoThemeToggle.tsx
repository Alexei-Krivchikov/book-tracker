"use client";

import { useRef, useState } from "react";

import { themeCookie, themeMaxAge } from "@shared/config/theme";
import { play } from "../model/animation";
import styles from "./demo.module.scss";

const sunPath =
  "M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1";
const moonPath = "M21 13A9 9 0 1 1 11 3a8 8 0 0 0 10 10Z";

export function DemoThemeToggle({ label }: { label: string }) {
  const [pressed, setPressed] = useState(false);
  const iconRef = useRef<HTMLSpanElement>(null);

  function toggle() {
    const root = document.documentElement;
    const isDark = getComputedStyle(root).colorScheme === "dark";
    const next = isDark ? "light" : "dark";
    root.dataset.theme = next;
    const secure = location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${themeCookie}=${next}; Path=/; Max-Age=${themeMaxAge}; SameSite=Lax${secure}`;
    setPressed(next === "dark");
    play(iconRef.current, { transform: ["rotate(-100deg) scale(.65)", "none"] }, 300);
  }

  return (
    <button
      type="button"
      className={styles.themeToggle}
      aria-label={label}
      aria-pressed={pressed}
      onClick={toggle}
    >
      <span ref={iconRef} className={styles.themeIcon}>
        <svg
          className={styles.sunIcon}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d={sunPath} />
        </svg>
        <svg
          className={styles.moonIcon}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d={moonPath} />
        </svg>
      </span>
    </button>
  );
}
