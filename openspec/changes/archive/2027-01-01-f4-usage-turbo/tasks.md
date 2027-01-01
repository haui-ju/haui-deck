## 1. Especificación

- [x] 1.1 `specs/usage-turbo/spec.md` (ADDED: estructura, los dos modos y lo que debe verse en cada app)

## 2. Monorepo

- [x] 2.1 `pnpm dlx create-turbo@latest turbo` en `project/usage` con pnpm; sin `.git` anidado; `pnpm install`
- [x] 2.2 Puertos 5194 (`web`) y 5193 (`docs`); `pnpm -C project/libs build` antes de enlazar `@haui-ju/i18n`

## 3. i18n

- [x] 3.1 `apps/web`: i18n por cookie (`src/i18n/config.ts`, `generated.ts`, `bundles/`, `locale.map.ts`, diccionarios de la app y de una vista, `LocaleSwitch`, layout con `<html lang dir>`)
- [x] 3.2 `apps/docs`: idioma en la URL (`app/[lang]`, `proxy.ts`, `generateStaticParams`, `alternates`, `Link`)
- [x] 3.3 Generar diccionarios con `node suit/front/deck-front-i18n/scripts/i18n.mjs` donde funcione y anotar como hallazgo lo que el script no soporte en un monorepo
- [x] 3.4 `.haui-deck/config.yaml` en la raíz con `workspace` y `packages`

## 4. Cierre

- [x] 4.1 `pnpm build` del monorepo (turbo) pasa; `next build` de `docs` marca estáticas las rutas con idioma; README; `openspec validate f4-usage-turbo`
