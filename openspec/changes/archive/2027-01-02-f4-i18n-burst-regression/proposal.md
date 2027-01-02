## Why

F4.89. La prueba adversarial "5 cambios en ráfaga" (`adversarial.spec.ts:144`, cookie en Next) fallaba ~4/50 con `lang` en `es` justo después de ver el texto en `en`. No es un desfase de `<html lang>` (texto y `lang` llegan en el mismo render del servidor) ni un estado final equivocado (el muestreo cada 100 ms durante 5 s termina siempre en `en`/`en`/cookie `en`). Es un repintado intermedio real: la página pinta `en`, luego `es` y al final `en`. Ocurre igual con el código anterior a F4.86 (`de533d4~1`), así que F4.86 no lo causó: solo cambió la probabilidad de caer en la ventana. Causa: en modo cookie `LatestNavigation` (espera 0) lanza enseguida un refresco con una elección que llega justo tras confirmarse el anterior y el servidor lee la cookie intermedia (`es`), pintándola antes de que el usuario termine de elegir.

## What Changes

- `LatestNavigation`: una elección a menos de 100 ms de la anterior sin nada en vuelo espera esa calma (trailing) en vez de lanzarse enseguida, y la persecución al confirmarse una navegación también espera la calma desde la última elección. La primera elección de una ráfaga y las elecciones separadas salen igual que antes.

## Capabilities

### Modified Capabilities
- `i18n-package`

## Impact

`project/libs/packages/i18n` (`LatestNavigation`), F4.89. Sin cambio de API ni de `save`.
