import { randomUUID } from "node:crypto";
import type { APIRequestContext, BrowserContext } from "@playwright/test";

export const BACKEND = "http://localhost:5197";

export interface Control {
  session: string;
  scenario: string;
  ms: number;
  locale: string | null;
  calls: { me: number; locale: number };
}

/** Una sesión nueva por caso: así ningún caso pisa el estado de otro. */
export const newSid = (): string => randomUUID();

/** Fija el escenario de `GET /v1/me` de la sesión. */
export const setScenario = async (
  request: APIRequestContext,
  sid: string,
  scenario: string,
  ms?: number
): Promise<void> => {
  const response = await request.post(`${BACKEND}/v1/control`, {
    headers: { "x-session": sid },
    data: { scenario, ms },
  });
  if (!response.ok()) throw new Error(`POST /v1/control respondió ${response.status()}`);
};

/** Guarda el idioma de la sesión como lo haría la app. */
export const saveLocaleInBackend = async (
  request: APIRequestContext,
  sid: string,
  locale: string
): Promise<void> => {
  const response = await request.patch(`${BACKEND}/v1/me/locale`, {
    headers: { "x-session": sid },
    data: { locale },
  });
  if (!response.ok()) throw new Error(`PATCH /v1/me/locale respondió ${response.status()}`);
};

/** Estado de la sesión: escenario, idioma guardado y conteo de llamadas. */
export const controlOf = async (request: APIRequestContext, sid: string): Promise<Control> => {
  const response = await request.get(`${BACKEND}/v1/control`, { headers: { "x-session": sid } });
  return (await response.json()) as Control;
};

/** Pone la cookie `sid` en el contexto para el origen de la app. */
export const useSid = async (context: BrowserContext, origin: string, value: string): Promise<void> => {
  await context.addCookies([{ name: "sid", value, url: origin }]);
};
