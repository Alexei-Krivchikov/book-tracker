"use client";

import { Moon, Sun } from "lucide-react";
import { useState } from "react";

import { themeCookie, themeMaxAge } from "@shared/config/theme";

import styles from "./ThemeToggle.module.scss";

export function ThemeToggle({ label }: { label: string }) {
  const [turns, setTurns] = useState(0);

  function toggle() {
    const root = document.documentElement;
    const dark = getComputedStyle(root).colorScheme === "dark";
    const next = dark ? "light" : "dark";
    root.dataset.theme = next;
    const secure = location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${themeCookie}=${next}; Path=/; Max-Age=${themeMaxAge}; SameSite=Lax${secure}`;
    setTurns((value) => value + 1);
  }

  return (
    <button
      className={`paper-button ${styles.toggle}`}
      type="button"
      aria-label={label}
      onClick={toggle}
    >
      <span className={styles.icon} style={{ rotate: `${turns * 360}deg` }}>
        <Sun className={styles.sun} size={20} aria-hidden="true" />
        <Moon className={styles.moon} size={20} aria-hidden="true" />
      </span>
    </button>
  );
}
