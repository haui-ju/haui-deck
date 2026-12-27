## Context

Diseño en `docs/usage/endpoint.usage.md` y `core.usage.md` §2. El generador de carpetas es la parte que no debe depender del criterio del modelo.

## Decisions

- **Carpeta decidida por script.** Alternativa: que la skill la deduzca con la tabla en prosa. Se descartó: 1000 endpoints y choques silenciosos; un script con tests da el mismo resultado siempre. El modelo solo aporta la forma de la respuesta (`array`, `object` o formato), que sale del contrato.
- **El choque se detecta con `queries.yml` y, si falta, con la carpeta en disco.** Así funciona antes de F4.24.
- **Dos pasos en `init`** (planear sin escribir, luego `--write`): la confirmación del usuario ocurre entre ambos.
- **Spec por búsqueda de candidatos** (`/openapi.json`, `/api-json`, `/swagger.json`, `/v3/api-docs`); Swagger 2.0 se rechaza.
- **Copia de `haui-config.mjs`** en cada skill (patrón del repo, verificado por `tests/config/yaml.test.mjs`).
- Decidido por el usuario el 2026-12-27: el servicio es siempre la primera carpeta; los nombres de hook y service no se preguntan.

## Risks

- `plan-folder` lee `core` de `config.yaml` (`core:` o `paths.core`); un proyecto con otra ruta debe pasar `--core`.
