## Why

F4.15: el paquete `@haui-ju/i18n` ya existe (`f4-i18n-nucleo`), pero la skill `deck-front-i18n` sigue generando el diseño viejo: valida `libs.i18n` en `config.yaml`, escribe un `index.ts` por vista con `I18n.define` y un `lib/i18n/locales.ts`. Las reglas (`i18n.md`, `architecture.md`) describen `useT(i18n)` y la clase estática. Este change alinea la skill y las reglas con el diseño de `i18n.usage.md`.

## What Changes

- i18n se activa cuando existe `src/i18n/config.ts`; `libs.i18n` desaparece de `config.yaml`. El generador lee `locales` y `defaultLocale` de ese archivo (solo literales; si no son literales, falla y lo dice).
- El generador escribe `src/i18n/generated.ts` (idioma por defecto estático, los demás con `loadScopes`, más `declare module '@haui-ju/i18n' { interface Register }`) en vez de un `index.ts` por vista. Los idiomas generados importan `Translation` de `@haui-ju/i18n`.
- Prefijo de cada diccionario = carpeta dueña (`views/billing/invoices/i18n` → `billing.invoices`, componente `LocaleSwitch` → `localeSwitch`); los textos del componente raíz viven en `src/i18n-app/` con prefijo vacío.
- Comando nuevo `init`: crea `src/i18n/config.ts`, `locale.map.ts`, `src/i18n-app/<defaultLocale>.locale.ts` (y `actions/saveLocale.ts` con `--next`) sin pisar lo existente, e indica instalar `@haui-ju/i18n`. Se retira `install` (`locales.ts`) e `index`.
- Reglas: `i18n.md` se reescribe (activación, `useT()` sin argumentos, `useLocale`, `createI18n`, persistencia, carga); `architecture.md` suma los alias `@i18n/*` y `@i18n-app/*` y el árbol nuevo; `code-quality.md` admite la instancia con estado de `createI18n` y el nombre de rol `*.map.ts`; `state-and-data.md` admite el store vanilla dentro de una lib.
- `usage/react`: `.haui-deck/config.yaml` sin `libs.i18n`; su `generated.ts` se regenera con el generador.

## Capabilities

### Modified Capabilities
- `front-i18n`: activación por `config.ts`, `generated.ts`, `init`, prefijos
- `front-rules`: regla `i18n.md` y estructura de ejemplo nuevas

## Impact

`suit/front/deck-front-i18n`, `suit/front/deck-front-rules/assets/rules/{i18n,architecture,code-quality,state-and-data}.md`, `tests/front-rules/i18n.test.mjs`, `project/usage/react`, `docs/ROADMAP.md` (F4.15 sigue ⬜ hasta `f4-i18n-next`), copias instaladas en `.claude/skills/`.

## Out of scope

- Entradas `/next`, `/next/client` y `usage/nextjs` (`f4-i18n-next`); con `--next` solo se escribe la plantilla del server action.
- Los tests de arquitectura `i18n-literals` e `i18n-scope`: no existen hoy en el repo (el catálogo quedó vacío); la regla los marca como pendientes.
- Que `/deck-core-add` instale el paquete: `@haui-ju/i18n` se instala con el gestor de paquetes.
- Leer `config.ts` con `oxc-parser`: las skills no llevan dependencias, así que se lee con un lector de literales propio (mismas restricciones: solo literales).
