## Context

Decisión de Fer el 2026-12-27: ejecutar `sync` significa querer los idiomas al día, sin preguntas.

## Decisions

- **El idioma por defecto gana.** Alternativa: preguntar ante cada conflicto (comportamiento anterior). Se descartó: interrumpe un flujo que el usuario ya pidió completar.
- **Una corrección a mano solo se conserva mientras el idioma por defecto no cambia (`edited`).** Si la fuente cambia, la corrección se hizo sobre un texto que ya no existe.
- **`unverified` e `invalid` también se retraducen.** Alternativa: adoptar `unverified`. Se descartó: es el caso que dio falsos «al día» (una traducción vieja que nadie puede verificar).
- **Nada se pisa sin dejar rastro**: `status` entrega el valor anterior y la skill lo lista al cerrar.
- **`orphans` solo se informa**: borrar archivos es destructivo y no forma parte de sincronizar.

## Risks

- Una corrección a mano valiosa se pierde si el idioma por defecto cambia. Se mitiga con la línea de cierre y con git.
