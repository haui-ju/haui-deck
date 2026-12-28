## Context

Decisión de Fer el 2026-12-27, al ver `useT('')` en `App`.

## Decisions

- **Vacío, `null` o `undefined` = raíz.** Alternativa: mantener `useT()` como clave completa y `useT('')` para la raíz. Se descartó: el caso común es la raíz y lo que cruza ámbitos es raro.
- **Se pierde la clave completa en los tipos.** Alternativa: un modo aparte (`useT.full()`). Se descartó: un `useT('ámbito')` por cada ámbito cubre el caso.
- **El traductor en ejecución no cambia**: el raíz no antepone prefijo, así que sigue resolviendo claves completas; solo el compilador las prohíbe.
- **`''` sigue válido** para no romper el código ya escrito.

## Risks

- Código que use `useT()` con claves completas deja de compilar. En este repo solo `usage` lo usaba y se migra aquí.
