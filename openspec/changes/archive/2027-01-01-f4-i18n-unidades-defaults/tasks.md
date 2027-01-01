## 1. Especificación

- [x] 1.1 Deltas en `specs/i18n-package/spec.md` (requisito de "Formas de `persist`" y "Configuración": `maxAge` en milisegundos, defaults en un solo lugar; copiar completos los MODIFIED) y en `specs/front-i18n/spec.md` ("Plantillas iniciales con init": `resolveTimeout` y `loadTimeout` explícitos)

## 2. Paquete

- [x] 2.1 `lib/defaults/index.ts` con las cuatro constantes y reemplazar las repetidas (`DEFAULT_TIMEOUT` en `lib/i18n/index.ts` y `next/loadI18n.ts`, `ONE_YEAR`, `DEFAULT_NAME`)
- [x] 2.2 `maxAge` en ms en `createPersist` y donde se escriba la cookie (`createNextInstance`, `NextI18nProvider`); conversión a segundos solo en el borde
- [x] 2.3 JSDoc con `@default` y unidad en cada campo de `Config`, `NextConfig`, `StorageSpec`, `Persist`; JSDoc de `createI18n`, `loadI18n` alineado
- [x] 2.4 Pruebas: una cookie con `maxAge: 20_000` escribe `max-age=20`; sin `maxAge` escribe un año; las constantes únicas; los tipos `maxAge` solo con cookie siguen así

## 3. Skill y regla

- [x] 3.1 `i18n.mjs`: plantillas `init` (Vite y Next) con `resolveTimeout: 1_500` y, en Vite, `loadTimeout: 5_000`; prueba en `tests/` de la skill
- [x] 3.2 `i18n.md` (regla) y `SKILL.md`: unidades y valores por defecto

## 4. Usage y cierre

- [x] 4.1 `project/usage/{react,nextjs}/src/i18n/config.ts` con `maxAge` en ms y README de cada uno al día; `fakeBackend.ts` de Next si escribe cookie con segundos (ajustar y decirlo)
- [x] 4.2 Changeset (major de `@haui-ju/i18n` por el cambio de unidad de `maxAge`; si aún no está publicado, minor) y `pnpm -C project/libs check`, `pnpm test`, `openspec validate f4-i18n-unidades-defaults`
