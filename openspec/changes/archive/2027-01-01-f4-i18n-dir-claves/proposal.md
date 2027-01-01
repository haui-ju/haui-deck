## Why

F4.49. Decisiones de Fer tras la auditoría de `@haui-ju/i18n`: (1) los idiomas de derecha a izquierda necesitan `dir="rtl"` además de `lang`; (2) `t('clave')` devuelve la clave en silencio cuando falta: conviene avisar.

## What Changes

- `lib/direction`: `directionOf(locale)` → `'rtl' | 'ltr'` por idioma base (ar, he, fa, ur, ps, sd, ug, yi, dv, ckb). `I18n.syncHtmlLang` fija también `<html dir>` cuando `htmlLang` no es `false`. `useLocale()` devuelve `dir`; el resultado de `loadI18n` también, para `<html lang dir>` en Next.
- Claves faltantes: opción `onMissingKey?: (key, locale) => void` en `Config` y `NextConfig`. En desarrollo (`NODE_ENV !== 'production'`) cada clave que falta avisa una sola vez con `console.warn`; si `onMissingKey` existe se llama siempre (también en producción), una vez por clave e idioma. La traducción devuelta no cambia (la clave).
- Aplica a `useT`, `I18n.translator()` y `getT`.

## Capabilities

### Modified Capabilities
- `i18n-package`

## Impact

`project/libs/packages/i18n` (`lib/direction` nuevo, `lib/i18n/index.ts`, `i18n.type.ts`, `hooks/useLocale.ts`, `next/loadI18n.ts`, `next/next.type.ts`, `next/getT.ts`, `lib/translate`, `hooks/useT.ts`), `i18n.md`, changeset.
