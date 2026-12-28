## Context

Decisiones tomadas por Fer el 2026-12-27 tras ver que `sync` no detectó un cambio en `es.locale.ts`. El hash por clave del lock ya es la forma de detectar cambios hechos a mano: se calcula sobre el valor interpretado (no sobre los bytes del archivo), así que clonar, el fin de línea o prettier no lo alteran.

## Decisions

- **Mantener el lock con hash por clave.** Alternativa: guardar el hash dentro de cada `<idioma>.locale.ts` y prescindir del lock; viaja con el archivo, pero ensucia el diccionario. Se eligió el lock.
- **El lock se versiona.** Sin él, quien clona el repositorio recibe `en` sin referencia y todo sale `unverified`. Hoy nada lo ignora.
- **`unverified` falla `check`.** Alternativa: solo informarlo. Se descartó: un verde que no puede verificar es el error que motivó el change.
- **Adoptar o retraducir, siempre preguntando.** Alternativa: retraducir todo lo `unverified`. Se descartó: pisaría correcciones manuales.
- **`adopt` guarda `out: null`.** Alternativa: `out = hash(traducción actual)`, que tratará la traducción como generada. Se descartó: no se sabe si alguien la corrigió, y con `out: null` un cambio posterior del idioma por defecto sale como `conflict` y la skill pregunta.
- **Lock estable.** Ámbitos e idiomas ordenados alfabéticamente, claves en el orden del diccionario por defecto, una entrada por línea: dos ramas que tocan claves distintas se fusionan sin conflicto.
- **Hook de aviso al editar el idioma por defecto: fuera.** Toca la configuración de cada proyecto instalado; merece su propio change.

## Risks

- Quien ya tiene un lock con el formato multilínea lo verá reescrito en el siguiente `apply` o `adopt`: un diff de una sola vez, sin cambio de contenido.
- Reordenar las claves de una regla numérica en `defaultLocale` cambia su hash. Es correcto: las reglas se evalúan de arriba hacia abajo.
