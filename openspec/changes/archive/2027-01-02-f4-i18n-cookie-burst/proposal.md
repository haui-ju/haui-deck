## Why

F4.71. Con el idioma en cookie (Next, sin idioma en la URL), cambiar de idioma varias veces muy rápido dejaba a veces la página en el idioma anterior (1 de 20 en `adversarial.spec.ts:144` y 3 de ~40 en `i18n-apps.spec.ts:476`, turbo web): el último clic no ganaba.

## What Changes

- Causa: cada `setLocale` escribía la cookie y llamaba a `router.refresh()` al momento; una ráfaga lanzaba varios refrescos solapados (y el server action `save` comparte la cola de acciones del router) y el payload RSC de uno anterior podía aplicarse el último. Es la misma carrera que en el modo URL (F4.69) con `router.refresh` en vez de `router.replace`.
- `LatestNavigation` admite una espera configurable. `NextI18nProvider` en modo cookie usa una instancia propia con espera 0: el primer refresco sale enseguida (sin latencia añadida), las elecciones siguientes solo recuerdan el último idioma y, al confirmarse (el `locale` recibido cambia), se refresca una vez más solo si el último pedido difiere del mostrado.
- Sin cambios en la cola de guardados ni en el guardado pendiente.

## Capabilities

### Modified Capabilities
- `i18n-package`

## Impact

`project/libs/packages/i18n` (`LatestNavigation`, `NextI18nProvider`) y sus pruebas.
