## Why

F4.54. `/deck-front-i18n` asume una sola app y su `init` de Next solo sabe el modo cookie: la app `usage/nextjs-url` tuvo que escribirse a mano (hallazgo de F4.50), y el `proxy.ts` repite los idiomas de `config.ts` porque no puede importarlo (hallazgo de F4.50).

## What Changes

- `/deck-front-i18n` (todos los comandos) trabaja sobre la app resuelta (`--app` o directorio actual) en Turborepo; en una app normal, igual que hoy.
- `init` en una app Next pregunta el modo: **cookie** (como hoy) o **URL** (`/es`, `/en`). Con URL genera `src/i18n/config.ts` con `routing: { url: lang, param: 'lang' }` (import de `next/root-params`), `src/proxy.ts` con `createI18nProxy({ locales, defaultLocale, persist })` y el `matcher`, la action `saveLocale` validada, y devuelve en `next` los pasos para mover `app/*` a `app/[lang]/*`, `generateStaticParams` con `localeParams` y `<html lang={i18n.locale} dir={i18n.dir}>`. No mueve archivos del usuario. En apps React (Vite) no pregunta.
- `init` detecta el tipo de la app leyendo su `package.json` (`next` o `react` + `vite`); `--next` deja de ser necesario (se conserva como sinónimo de modo cookie en Next por compatibilidad).
- `sync`/`check` mantienen iguales los idiomas de `config.ts` y de `proxy.ts`: `check` lo informa como desfasado y `sync` reescribe la lista del proxy.

## Capabilities

### Modified Capabilities
- `front-i18n`

## Impact

`suit/front/deck-front-i18n` (scripts y `SKILL.md`), `tests/front-rules/i18n.test.mjs`, `i18n.md` si describe `init`.
