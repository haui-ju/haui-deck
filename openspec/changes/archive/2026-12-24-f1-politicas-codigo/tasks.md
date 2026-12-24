## 1. Reglas

- [x] 1.1 `architecture.md`: sección Imports (`./`, `@/`, nunca `../`) y tamaño de carpeta con aviso a 10 y fallo a 20 (F1.2). Verificar: lectura y ejemplos de código.
- [x] 1.2 `code-quality.md`: Zod solo en entradas, sección Pruebas (`tests/` espejo; obligatorias en mappers, libs y hooks con lógica), renumeración. Verificar: referencias de `SOLUTIONS.md` actualizadas.

## 2. Test de arquitectura

- [x] 2.1 `folder-size` con aviso y fallo; `import-style`; `tests-exist` (F1.13). Verificar: fixtures con `../`, mapper sin prueba, 12 y 22 archivos.
- [x] 2.2 `deck-front-tooling`: `warnings` si falta el alias `@/*`. Verificar: `tsconfig` sin alias en el escenario de prueba.

## 3. Plantillas e integración

- [x] 3.1 Plantillas de `core` con `@/` y plantilla de prueba de mapper. Verificar: `templates.md` sin `../`.
- [x] 3.2 App de ejemplo: alias `@/` en tsconfig, vite y vitest; imports convertidos; pruebas de 3 mappers y de `Api`. Verificar: tsc, oxlint, prettier, arquitectura (15 archivos de test) y Playwright en verde.
