import { expect, test as base } from "@playwright/test";
import { newSid, useSid } from "./backend";

/**
 * `test` de Playwright con una sesión propia (`sid`) en cada caso: las apps leen el idioma del usuario en el backend (por defecto `usr_1`, compartido), así que sin una sesión propia un caso heredaría el idioma que dejó otro.
 */
export const test = base.extend<{ sid: string }>({
  sid: [
    async ({ context, baseURL }, use) => {
      const sid = newSid();
      if (baseURL) await useSid(context, baseURL, sid);
      await use(sid);
    },
    { auto: true },
  ],
});

export { expect };
