## 1. Especificación

- [x] 1.1 Deltas en `specs/usage-backend/spec.md` y `specs/usage-turbo/spec.md` (ADDED: apps conectadas y guion e2e común)

## 2. Apps

- [x] 2.1 `react`: `sid`, `resolve` y `save` contra el backend
- [x] 2.2 `nextjs` y `turbo/apps/web`: `resolve` en servidor con `sid`, `saveLocale` con `PATCH`; quitar el `resolve` de 10 s
- [x] 2.3 `nextjs-url` y `turbo/apps/docs`: `save` con `PATCH`
- [x] 2.4 Cada app pasa su typecheck/lint/build

## 3. e2e

- [x] 3.1 `tests/i18n-apps.spec.ts` con proyectos `react`, `nextjs`, `nextjs-url`, `turbo-web`, `turbo-docs` y el guion del diseño; `webServer` del backend, `nextjs-url` y `turbo`; reutilizar 5198/5199
- [x] 3.2 Ajustar `tests/i18n.spec.ts` al backend; README de e2e
- [x] 3.3 Todo el e2e de i18n pasa sin ventana; `openspec validate f4-usage-backend-e2e`
