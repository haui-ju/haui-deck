# Uso posterior y variables

Comandos: `oxlint src`, `prettier --check src`, `vitest run tests/architecture`.

- **Otra carpeta de código:** `ARCH_SRC=apps/web/src,packages/ui/src`.
- **`tsconfig`:** el que incluya `tests/` necesita `"types": ["node"]`.
- **Turborepo:** se instala en cada app (`apps/<app>/tests/architecture`, `.oxlintrc.json`, etc.); ejecuta los comandos desde la carpeta de la app y `ARCH_SRC` por defecto es su `src`.
- **Monorepo:** los exports de un paquete que otro paquete importa por su nombre (`@repo/ui/Button`) se consideran consumidos (no se resuelven archivo por archivo).
- **Avisos** (carpetas con más de 10 elementos): se imprimen en terminal; sin terminal interactiva, con `--reporter=verbose`. `ARCH_WARN_ENTRIES` y `ARCH_MAX_ENTRIES` cambian el aviso y el máximo de elementos por carpeta (10 y 20 por defecto).
- **Pruebas de mappers y libs:** viven en el `__test__/` de su carpeta.
- **vitest:** su configuración debe incluir `src/**/*.test.{ts,tsx}` y `tests/**/*.test.{ts,tsx}` (sin `e2e/`, que es de Playwright).
- **Sin código en `ARCH_SRC`:** el test de arquitectura falla (no pasa en vacío).
