## Context

El contrato lo consume `endpoint-core` (input/output, dictionary, errores). Debe decir lo mismo que el core: input = lo que recibimos, output = lo que enviamos.

## Decisions

- **Aplanar con puntos** (`data[].plantaId`) en lugar de una tabla por esquema. Alternativa: sección `Esquemas` con un `###` por tipo. Se descartó: el core necesita ver el camino completo del campo y las tablas padre-hijo repartían la información.
- **Profundidad máxima 4 y sin ciclos** (pila de `$ref`): un esquema recursivo no cuelga el generador.
- **Mensaje de error del `example`**: el spec rara vez lo trae; sin él la celda queda en `—`, no se inventa.
- **Hora en UTC** (`YYYY-MM-DD HH:MM:SS`) para que dos máquinas generen lo mismo.
- Decidido por el usuario el 2026-12-27 (tabla «Qué falta cambiar en el generador»).
