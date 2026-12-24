## 1. Regla

- [x] 1.1 Actualizar `architecture.md`: layout, tabla de imports y tabla «Dónde vive un componente» (F1.2). Verificar: se instala en la app con `deck-front-rules`.

## 2. Test de arquitectura

- [x] 2.1 Capa `app` y reglas de importación en `support.ts` (F1.13). Verificar: genérico → app y genérico → core fallan; app → core pasa.
- [x] 2.2 Prueba `app-components`: alcanzado por ≥2 vistas, también por cadena (F1.13). Verificar: `Solo` falla; `Shared` y `Chain`/`Inner` pasan.

## 3. Integración

- [x] 3.1 Reinstalar en `project/pruebas/mvp1/app` y repetir lint, prettier y test de arquitectura. Verificar: 8/8.
