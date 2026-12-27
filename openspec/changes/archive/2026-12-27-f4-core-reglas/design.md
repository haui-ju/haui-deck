## Context

`core.usage.md` es la fuente; las reglas lo resumen sin repetirlo entero y lo enlazan.

## Decisions

- **Servicio siempre como primera carpeta** (usuario, 2026-12-27). Alternativa: carpeta solo con dos o más backends. Se descartó: agregar el segundo backend movería todo.
- **Nombres fijos por endpoint** en vez de nombre de símbolo por archivo. Alternativa: `getUsersList.ts`. Se descartó: con 1000 endpoints los nombres fijos permiten generar, buscar y revisar sin leer.
- **Reglas cortas, ejemplos en el usage.** `core.md` se carga al editar `core/`; el árbol y la tabla de acciones bastan.

## Risks

- Proyectos con el core viejo quedan fuera de regla hasta migrarlos; no hay migración automática (fuera de alcance).
