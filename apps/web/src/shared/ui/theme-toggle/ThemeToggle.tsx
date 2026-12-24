"use client";

import { Moon, Sun } from "lucide-react";
import { useRef } from "react";

import { themeCookie, themeMaxAge } from "@shared/config/theme";

import styles from "./ThemeToggle.module.scss";

export function ThemeToggle({ label }: { label: string }) {
  const icon = useRef<HTMLSpanElement>(null);

  function toggle() {
    const root = document.documentElement;
    const dark = getComputedStyle(root).colorScheme === "dark";
    const next = dark ? "light" : "dark";
    root.dataset.theme = next;
    const secure = location.protocol === "https:" ? "; Secure" : "";
    document.cookie = `${themeCookie}=${next}; Path=/; Max-Age=${themeMaxAge}; SameSite=Lax${secure}`;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    icon.current?.animate(
      { transform: ["rotate(-100deg) scale(.65)", "none"] },
      { duration: 300, easing: "cubic-bezier(.22,.75,.22,1)" },
    );
  }

  return (
    <button className={styles.toggle} type="button" aria-label={label} onClick={toggle}>
      <span ref={icon} className={styles.icon}>
        <Sun className={styles.sun} size={20} aria-hidden="true" />
        <Moon className={styles.moon} size={20} aria-hidden="true" />
      </span>
    </button>
  );
}
