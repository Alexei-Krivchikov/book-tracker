import type { MetadataRoute } from "next";

import { defaultLocale, locales, localizedPath } from "@shared/config/locale";
import { siteUrl } from "@shared/config/site";

const publicSections = ["home", "demo"] as const;

export default function sitemap(): MetadataRoute.Sitemap {
  return publicSections.flatMap((section) => {
    const languages = Object.fromEntries(
      locales.map((language) => [language, `${siteUrl}${localizedPath(language, section)}`]),
    );

    return locales.map((locale) => ({
      url: `${siteUrl}${localizedPath(locale, section)}`,
      alternates: {
        languages: {
          ...languages,
          "x-default": `${siteUrl}${localizedPath(defaultLocale, section)}`,
        },
      },
    }));
  });
}
