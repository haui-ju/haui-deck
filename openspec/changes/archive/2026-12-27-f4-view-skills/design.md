## Context

`core.usage.md` §3: una vista, un `dictionary.tsx`; la clave es el valor del front, nunca el del backend.

## Decisions

- **Script determinista** que lee `DEFINITIONS`, la constante pública y el tipo del `dictionary.ts` generado por `endpoint-core`; si el formato no coincide, falla con un mensaje claro en lugar de adivinar.
- **Clave i18n = `<constante sin la entidad>.<valor>`**: `plants` + `PLANT_STATUS` → `status.active` (la entidad se omite si repite a la vista); si no, `plantStatus.active`. Alternativa: siempre incluir la constante. Se descartó por ruido.
- **Texto inicial = el nombre del valor** («Active») en todos los idiomas; la traducción real es del usuario.
- **Segunda ejecución sin cambios**: si `dictionary.tsx` ya tiene `X_VIEW` no se toca.
