import { expect, test } from "@playwright/test";

import { headerMessages } from "../../apps/web/src/widgets/showcase-header/model/messages";
import { showcaseMessages } from "../../apps/web/src/pages/showcase/model/messages";
import {
  bookMessages,
  searchMessages,
  shelfMessages,
  statsMessages,
} from "../../apps/web/src/modules/demo/copy";

const roles = [
  ["text", "bg", 4.5],
  ["text", "surface", 4.5],
  ["muted", "bg", 4.5],
  ["muted", "surface", 4.5],
  ["accent", "bg", 4.5],
  ["on-accent", "accent", 4.5],
  ["success", "surface", 4.5],
  ["success", "line", 3],
  ["reading", "surface", 4.5],
  ["gold", "surface", 4.5],
  ["focus", "surface", 3],
  ["focus", "bg", 3],
  ["input-edge", "surface", 3],
] as const;

function dictionaryShape(
  value: Record<string, unknown>,
  prefix = "",
): string[] {
  return Object.entries(value)
    .flatMap(([key, entry]) => {
      const path = prefix + key;
      if (
        typeof entry === "object" &&
        entry !== null &&
        !Array.isArray(entry)
      ) {
        return dictionaryShape(entry as Record<string, unknown>, path + ".");
      }
      return [path];
    })
    .sort();
}

function luminance(color: string) {
  const values = color.match(/\d+/g)?.map(Number);
  if (!values || values.length !== 3) throw new Error(`Expected RGB: ${color}`);
  const [red, green, blue] = values.map((value) => {
    const channel = value / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

test("Russian and English dictionaries expose the same keys", () => {
  for (const { ru, en } of [
    headerMessages,
    showcaseMessages,
    shelfMessages,
    bookMessages,
    searchMessages,
    statsMessages,
  ]) {
    expect(dictionaryShape(en)).toEqual(dictionaryShape(ru));
  }
});

test("the design kit demonstrates the shared palette and readable controls in both themes", async ({
  page,
}) => {
  await page.goto("/design-kit");
  await expect(
    page.getByRole("heading", { name: "Book Tracker design kit" }),
  ).toBeVisible();

  for (const theme of ["Light", "Dark"]) {
    const panel = page.getByRole("region", { name: theme });
    const palette = await panel.evaluate(
      (element, names) => {
        const probe = document.createElement("span");
        element.appendChild(probe);
        const colors = Object.fromEntries(
          [...new Set(names)].map((name) => {
            probe.style.color = `var(--paper-${name})`;
            return [name, getComputedStyle(probe).color];
          }),
        );
        probe.remove();
        return colors;
      },
      roles.flatMap(([foreground, background]) => [foreground, background]),
    );

    for (const [foreground, background, minimum] of roles) {
      const values = [
        luminance(palette[foreground]),
        luminance(palette[background]),
      ].sort((a, b) => b - a);
      expect(
        (values[0] + 0.05) / (values[1] + 0.05),
        `${theme}: ${foreground} against ${background}`,
      ).toBeGreaterThanOrEqual(minimum);
    }

    const primary = panel.getByRole("button", { name: "Primary action" });
    await expect(primary).toHaveCSS("background-color", palette.accent);
    await expect(primary).toHaveCSS("color", palette["on-accent"]);
    await expect(
      panel.getByRole("searchbox", { name: "Book search" }),
    ).toHaveCSS("border-top-color", palette["input-edge"]);
    await expect(panel.getByRole("article")).toHaveCSS(
      "background-color",
      palette.surface,
    );
    await expect(panel.getByRole("img", { name: /Rated/ })).toHaveCSS(
      "color",
      palette.gold,
    );
    await expect(panel.getByRole("progressbar")).toHaveCSS(
      "background-color",
      palette.line,
    );
    await expect(panel.getByText("Book saved.")).toHaveCSS(
      "color",
      palette.success,
    );
    await expect(
      panel.getByRole("link", { name: "View sample shelf" }),
    ).toHaveCSS("color", palette.accent);
  }

  const covers = page.getByTestId("book-cover");
  const coverColors = await covers.evaluateAll((elements) =>
    elements.map((cover) => getComputedStyle(cover).backgroundColor),
  );
  expect(coverColors).toHaveLength(2);
  expect(coverColors[0]).toBe(coverColors[1]);
});

test("design kit controls consume custom properties instead of fixed colors", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/design-kit");
  const panel = page.getByRole("region", { name: "Light" });
  const primary = panel.getByRole("button", { name: "Primary action" });
  const field = panel.getByRole("searchbox", { name: "Book search" });
  await panel.evaluate((element) => {
    element.style.setProperty("--paper-accent", "rgb(80, 29, 61)");
    element.style.setProperty("--paper-input-edge", "rgb(94, 97, 121)");
    element.style.setProperty("--paper-focus", "rgb(54, 74, 112)");
    element.style.setProperty("--paper-gold", "rgb(71, 59, 85)");
    element.style.setProperty("--paper-success", "rgb(30, 67, 55)");
    element.style.setProperty("--paper-line", "rgb(88, 85, 100)");
    element.style.setProperty("--paper-surface", "rgb(233, 239, 242)");
  });

  await expect(primary).toHaveCSS("background-color", "rgb(80, 29, 61)");
  await expect(
    panel.getByRole("button", { name: "Read", exact: true }),
  ).toHaveCSS("background-color", "rgb(80, 29, 61)");
  await expect(
    panel.getByRole("link", { name: "View sample shelf" }),
  ).toHaveCSS("color", "rgb(80, 29, 61)");
  await expect(field).toHaveCSS("border-top-color", "rgb(94, 97, 121)");
  await expect(panel.getByRole("article")).toHaveCSS(
    "background-color",
    "rgb(233, 239, 242)",
  );
  await expect(panel.getByRole("img", { name: /Rated/ })).toHaveCSS(
    "color",
    "rgb(71, 59, 85)",
  );
  await expect(panel.getByRole("progressbar")).toHaveCSS(
    "background-color",
    "rgb(88, 85, 100)",
  );
  await expect(panel.getByText("Book saved.")).toHaveCSS(
    "color",
    "rgb(30, 67, 55)",
  );
  await page.keyboard.press("Tab");
  await expect(primary).toBeFocused();
  await expect(primary).toHaveCSS("outline-color", "rgb(54, 74, 112)");
});

test("translated shelf messages use the expected parameters", () => {
  for (const locale of ["ru", "en"] as const) {
    const names = (template: string) =>
      [...template.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort();
    expect(names(shelfMessages[locale].visibleBooks)).toEqual([
      "total",
      "visible",
    ]);
    expect(names(bookMessages[locale].rating)).toEqual(["rating"]);
    expect(names(bookMessages[locale].readingProgress)).toEqual([
      "percent",
      "read",
      "total",
    ]);
    expect(names(searchMessages[locale].found)).toEqual(["count"]);
    expect(names(statsMessages[locale].goalProgress)).toEqual([
      "read",
      "target",
    ]);
    expect(names(statsMessages[locale].goalRemaining)).toEqual(["left"]);
    expect(names(statsMessages[locale].rating)).toEqual(["rating"]);
    expect(names(statsMessages[locale].monthItem)).toEqual(["count", "month"]);
    expect(names(statsMessages[locale].monthlySummary)).toEqual([
      "details",
      "total",
    ]);
    expect(names(statsMessages[locale].cardGoalValue)).toEqual([
      "read",
      "target",
    ]);
  }
});
