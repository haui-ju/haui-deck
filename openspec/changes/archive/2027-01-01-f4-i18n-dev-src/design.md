## Decisiones

- `dev` solo relaja lo que impide desarrollar en http; nunca baja la seguridad en producción: sin `dev` se asume producción.
- En Next, `dev` llega al cliente dentro del resultado de `loadI18n` (es un booleano serializable).
- La negativa por falta de `src/` es un error con el camino exacto a seguir; la skill no mueve archivos.
