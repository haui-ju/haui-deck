## Why

F4.86. La ronda 3 de ruptura encontró fallos reales en `@haui-ju/i18n`: `LocaleClock` usa `performance.timeOrigin + now`, que tras un salto del reloj o una suspensión deja a las pestañas rechazándose entre sí; `tick` emite un contador inválido (2^53) al llegar al máximo entero seguro; `new LocaleClock(tab)` no valida `tab` y produce versiones que nadie acepta; el id aleatorio se crea al construir, y en un build real de Next con `cacheComponents` el modo URL no compila ("unstable value `crypto.randomUUID()` in a Client Component"); y el plazo de `wanted` (10 s) coincide con el de `save` (10 s), así que con un guardado en vuelo puede caducar y adoptarse un `resolve` con el idioma viejo.

## What Changes

- `LocaleClock` usa `Date.now()` con monotonía por pestaña y acepta `wall <= max(Date.now(), mayor wall aceptado) + 60 000`.
- `tick` pasa a `wall + 1` con contador 0 si el contador superaría `Number.MAX_SAFE_INTEGER`.
- `new LocaleClock(tab)` lanza `RangeError` si `tab` no es una cadena de 1 a 64 caracteres.
- El id de pestaña es perezoso: se crea al primer uso, nunca al construir, renderizar en servidor ni evaluar módulos.
- `SaveQueue` expone `isBusy()` y `onIdle()`; en `NextSync`, `wanted` y `target` no caducan con un guardado en curso (el plazo se rearma al terminar) y `resolve` no se aplica mientras haya uno.
- `docs/usage/i18n.usage.md`: contrato nuevo, limitación del reintento sin red en `vite dev` (un `import()` fallido queda en el mapa de módulos del navegador) y plantilla actual de `locale.map.ts` (solo `LOCALE_MAP`).

## Capabilities

### Modified Capabilities
- `i18n-package`

## Impact

`project/libs/packages/i18n` (F4.86) y `docs/usage/i18n.usage.md`. Sin cambio de formato del canal. Fuera de alcance: `@haui-ju/web`, las apps de `project/usage`, la skill `deck-front-i18n` y `docs/ROADMAP.md`.
