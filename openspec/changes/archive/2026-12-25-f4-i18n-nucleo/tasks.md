## 1. Regularizar lo hecho (F4.15)

- [x] 1.1 `tests/core-add/add.test.mjs`, `tests/config/yaml.test.mjs` y `package.json` de la raíz: dejar de depender de `api`, `arrow`, `i18n` y de `project/libs/tests/architecture`; el catálogo real vacío se prueba con el escenario «Catálogo vacío» — verificar con `pnpm test`
- [x] 1.2 `deck-core-add list` con catálogo vacío: informa «no hay librerías» y sale con 0 — verificar con el test nuevo
- [x] 1.3 Quitar de `openspec/specs/` y `docs/` las rutas `usage/react-app` y `usage/backend` que ya no existen y de `docs/avances.md` los bloques de archivos borrados — verificar con `node tests/docs/avances.test.mjs`

## 2. Núcleo del paquete (F4.15)

- [x] 2.1 `lib/i18n`: `createI18n` con validación de la config, store por instancia, `ready`, `getLocale`, `subscribe`, `<html lang>` — verificar con `__test__/I18n.test.ts`
- [x] 2.2 Orden del idioma inicial: `resolve`, `resolveTimeout`, idioma inexistente, error y respuesta tardía con `applyLocale` — verificar con tests de cada escenario
- [x] 2.3 `persist`: `storage` (cookie, `localStorage`, `sessionStorage`, `name`, `maxAge`) y `save`, orden y fallos (`false`, `console.error`, `onError`) — verificar con tests
- [x] 2.4 `setLocale` y `applyLocale` con carrera entre dos cambios — verificar con test
- [x] 2.5 Traducción: variable ausente vacía, `0` y vacío se pintan, reglas numéricas, `parts` — verificar con los tests migrados del I18n anterior
- [x] 2.6 `lib/loadScopes`: prefijos, carga única, diccionario cargado antes de cambiar — verificar con `__test__/loadScopes.test.ts`
- [x] 2.7 Tipos `Register`, `Locale`, `Translation`, `Translator` con claves prefijadas — verificar con `@ts-expect-error` en los tests

## 3. Entrada React (F4.15)

- [x] 3.1 `components/I18nProvider`, `hooks/useT`, `hooks/useLocale` y la entrada `react/index.ts` — verificar con `hooks/__test__/useT.test.ts` y el test del provider
- [x] 3.2 `tsdown.config.ts` con las entradas `index` y `react`, `exports` de `package.json` y `'use client'` en `dist/react.mjs` — verificar con `pnpm build` y leyendo la primera línea
- [x] 3.3 `pnpm check` de `project/react` en verde (tipos, lint, formato, build, pruebas)

## 4. Prueba en `usage/react` (F4.15)

- [x] 4.1 `usage/react`: `src/i18n/config.ts`, `src/i18n/generated.ts` (a mano), `src/i18n-app/`, `src/i18n/locale.map.ts` y 3 vistas de ejemplo con su `i18n/`; alias `@i18n` e `@i18n-app` — verificar con `pnpm typecheck`, `pnpm lint`, `pnpm build`
- [x] 4.2 Comprobar en el navegador (`pnpm dev`): cambiar de idioma, recargar, `resolve` lento y backend que devuelve un idioma inexistente — dejar el resultado en `docs/playwright-mvp1.md` o en `design.md`
- [x] 4.3 Cerrar el change: F4.15 sigue ⬜ (faltan `f4-i18n-skill` y `f4-i18n-next`)
