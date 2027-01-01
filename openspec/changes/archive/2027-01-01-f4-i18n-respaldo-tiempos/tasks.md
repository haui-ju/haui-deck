## 1. Especificación

- [x] 1.1 Escribir los deltas de `specs/i18n-package/spec.md` (MODIFIED de "Idioma inicial" e "Idioma por petición en Next": copiar completos los requisitos y todos sus escenarios; ADDED para el timeout de carga y el reporte a `onError`)

## 2. Next

- [x] 2.1 `next/loadI18n.ts`: en timeout o error de `resolve` (salvo las señales internas de Next que ya se relanzan) usar `fromRequest` en vez de `defaultLocale`; reportar el timeout a `onError`
- [x] 2.2 Pruebas: timeout con cookie válida → idioma de la cookie; timeout sin cookie → `Accept-Language`; con `detect: false` → `defaultLocale`; error de `resolve` → igual; `onError` recibe el timeout

## 3. React

- [x] 3.1 `lib/i18n/index.ts` (`decide`): en timeout o error usar `fallback()`; `applyLate` sigue aplicando la respuesta tardía; reportar el timeout a `onError`
- [x] 3.2 Opción `loadTimeout` (ms, por defecto 5000) en `Config` (`i18n.type.ts`) y en `createI18n`: en `start()` el idioma inicial no elegido por defecto espera la carga como máximo `loadTimeout`; al vencer se pinta `defaultLocale`, se reporta a `onError` y, al terminar la carga, se aplica salvo que haya habido otro cambio
- [x] 3.3 Pruebas con `vi.useFakeTimers`: timeout de `resolve` con idioma guardado; respuesta tardía que se aplica; carga lenta que vence `loadTimeout` y luego se aplica; `setLocale` del usuario durante la espera no se pisa; `onError` llamado en cada caso

## 4. Cierre

- [x] 4.1 JSDoc de `createI18n` y `loadI18n` al día (el orden de respaldo y `loadTimeout`); changeset en `project/libs/.changeset/` (minor de `@haui-ju/i18n`)
- [x] 4.2 `pnpm -C project/libs check` y `openspec validate f4-i18n-respaldo-tiempos` pasan
