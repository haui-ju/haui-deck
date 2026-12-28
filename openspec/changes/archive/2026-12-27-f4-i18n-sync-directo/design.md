## Context

Decisión de Fer el 2026-12-27: ejecutar `sync` significa querer los idiomas al día, sin preguntas.

## Decisions

- **El idioma por defecto gana.** Alternativa: preguntar ante cada conflicto (comportamiento anterior). Se descartó: interrumpe un flujo que el usuario ya pidió completar.
- **Tampoco se conserva una edición a mano con la fuente sin cambios (`edited`).** Alternativa: respetarla. Se descartó (Fer, 2026-12-27): quien ejecuta `sync` quiere todos los idiomas iguales al idioma por defecto; lo que se quiera cambiar se cambia ahí.
- **`adopt` guarda `out` = hash de lo actual.** Alternativa: `out: null` (protegía correcciones a mano). Ya no tiene sentido; una entrada con `out: null` heredada se trata como `unverified`.
- **`unverified` e `invalid` también se retraducen.** Alternativa: adoptar `unverified`. Se descartó: es el caso que dio falsos «al día» (una traducción vieja que nadie puede verificar).
- **Nada se pisa sin dejar rastro**: `status` entrega el valor anterior y la skill lo lista al cerrar.
- **`tidy` borra los idiomas huérfanos sin preguntar.** Alternativa: solo informarlos (comportamiento anterior). Se descartó (Fer, 2026-12-27): quitar un idioma de `locales` es la orden de borrarlo. Es un comando aparte para que `status` y `check` sigan sin escribir.
- **Al cambiar `defaultLocale`, el idioma anterior se regenera desde el nuevo** (`default wins`); el nuevo principal pasa de archivo generado a diccionario propio (`tidy`, antes de `status`), porque si no los dos archivos se referirían en círculo con `satisfies Translation`.

## Risks

- Una corrección a mano valiosa en un idioma generado se pierde al correr `sync`. Se mitiga con la línea de cierre y con git.
