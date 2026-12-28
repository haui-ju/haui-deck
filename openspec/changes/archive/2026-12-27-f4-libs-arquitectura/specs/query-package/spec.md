## ADDED Requirements

### Requirement: Estructura según la arquitectura base
El paquete `@haui-ju/query` SHALL organizar `src/` con `lib/<nombre>/index.ts`, `hooks/`, `components/QueryProvider/index.tsx`, las entradas de subruta como carpetas (`react/index.ts`, `next/index.ts`), un `__test__/` por carpeta con prueba y `src/index.ts` como API pública sin lógica; los nombres exportados y `exports` del `package.json` SHALL no cambiar.

#### Scenario: Entradas de subruta
- **WHEN** se compila el paquete
- **THEN** `dist/` conserva `index`, `react` y `next`, y `react.mjs` comienza con `'use client'`
