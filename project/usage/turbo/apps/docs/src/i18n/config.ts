import type { NextConfig } from "@haui-ju/i18n/next";
import { lang } from "next/root-params";
import { saveLocale } from "./actions/saveLocale";
import { loaders } from "./generated";

export const i18nConfig = {
  locales: ["es", "en"] as const,
  defaultLocale: "es",
  loaders,
  dev: true,
  persist: { storage: { type: "cookie", sameSite: "none" }, save: saveLocale },
  routing: { url: lang, param: "lang" },
} as const satisfies NextConfig;
