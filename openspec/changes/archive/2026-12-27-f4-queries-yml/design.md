## Context

El script ya recorre el core buscando `.get('/…')`; el cambio reutiliza ese recorrido.

## Decisions

- **Un `queries.yml` por carpeta padre** (un solo nivel arriba del endpoint), no uno global: con 1000 endpoints un archivo pasa de 6000 líneas y todo PR lo tocaría. Decidido por el usuario el 2026-12-27.
- **`invalidates` por import de `invalidate.ts`**, no por llamadas: es la forma que fija `core.md` para invalidar.
- **`usedBy` por nombre**: los hooks de la carpeta más lo que su `index.ts` exporta con `default as`; es una búsqueda de texto, igual que la de `index.yml`.
- **Se conserva `index.yml`/`pending.yml`** para no romper `endpoint-find` ni el hook.

## Risks

- Un nombre de hook repetido en dos carpetas atribuye usos de más; se acepta igual que en `index.yml`.
