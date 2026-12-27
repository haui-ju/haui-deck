## Context

El usuario decidió el 2026-12-27 que el índice se reduce a `queries.yml` (el diseño de `core.usage.md` reemplaza a lo existente).

## Decisions

- **`endpoint-find` lee los `queries.yml` y los nombres de los docs**, en vez de un `index.yml` generado. Alternativa: conservar `index.yml` solo para la búsqueda. Se descartó: era una segunda copia de la misma traza.
- **`pending` y `uncovered` se calculan al consultar**: comparan las entradas de `queries.yml` con los `.md` por método y forma del path (`{param}` y `${expr}` son comodines), igual que antes.
- **`queries.yml` no guarda el doc ni los hooks**: el doc sale del emparejado con `docs/endpoints` y los hooks son los de la carpeta (`useXxx`).
