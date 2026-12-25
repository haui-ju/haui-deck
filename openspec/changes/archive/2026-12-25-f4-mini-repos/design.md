## Decisiones

- El mini repo imita un `src/` de proyecto: los alias (`@lib`, `@hooks`…) y los imports de los archivos son los mismos antes y después de copiarlos.
- Una sola fuente para versiones: `project/libs/package.json`; el manifiesto solo nombra dependencias.
- `tests/architecture/support.ts` de `project/libs` es copia de la plantilla de `deck-front-tooling`; un test lo vigila. `src/lib/i18n/locales.ts` es un archivo de apoyo (se genera en cada proyecto) y no está en el manifiesto.
- `project/react` conserva sus copias instaladas de las libs; `plan` sobre él debe dar `same`.
