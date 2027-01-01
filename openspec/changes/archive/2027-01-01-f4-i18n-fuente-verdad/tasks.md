## 1. Especificación

- [x] 1.1 Deltas (MODIFIED copiando completos los requisitos con todos sus escenarios; ADDED para lo nuevo) en `i18n-package`, `front-i18n`, `usage-backend`, `usage-turbo`

## 2. Librería

- [x] 2.1 Modelo de idioma inicial con `resolve` (500 ms, respaldo, cookie actualizada, aborto solo en servidor, reintentos en cliente); `loadI18n` indica el origen
- [x] 2.2 `NextI18nProvider`: reintento de `resolve` (server action) tras hidratar; aplicar = cookie + `router.refresh()`
- [x] 2.3 Revalidación al volver a la pestaña (`revalidate`) y `BroadcastChannel`
- [x] 2.4 Guardado pendiente (`<nombre>-pending`, reintentos, `pending`/`retrySave` en `useLocale` y en la instancia; servidor de Next respeta el pendiente)
- [x] 2.5 Cookie `sameSite` (y `Secure` con `none`)
- [x] 2.6 Pruebas de cada punto (timers falsos, BroadcastChannel y visibilitychange simulados)

## 3. Skill y regla

- [x] 3.1 `i18n.mjs init`: `src/i18n/actions/resolveLocale.ts` y `saveLocale.ts` (React async, Next `'use server'`), `config.ts` que los importa, matcher nuevo en `proxy.ts`; prueba
- [x] 3.2 `i18n.md`: modelo, pendiente, sincronía, `sameSite`, carpeta `actions`, matcher nuevo

## 4. Usage y e2e

- [x] 4.1 Cada app con su modo y la carpeta `actions`; usuario simulado `usr_1`; matcher nuevo en los `proxy.ts`
- [x] 4.2 e2e: multi-dispositivo, pestañas, revalidación al volver, pendiente con backend caído y reintento, y el resto del guion ajustado; iframe cross-site con `sameSite: 'none'` si hay https (si no, documentado)

## 5. Cierre

- [x] 5.1 Changeset (minor), reinstalar la skill, `pnpm -C project/libs check`, `pnpm test`, e2e de i18n en verde, `openspec validate f4-i18n-fuente-verdad`
