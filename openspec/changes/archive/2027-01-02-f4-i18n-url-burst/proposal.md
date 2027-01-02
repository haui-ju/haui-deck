## Why

F4.69. Con el idioma en la URL (Next), cambiar de idioma varias veces muy rápido dejaba la página en un idioma anterior (de cada 3 o 4 ráfagas, una terminaba en `/es` eligiendo `en` al final): el último clic no ganaba.

## What Changes

- Causa: cada `setLocale` llamaba a `router.replace` al momento, así que una ráfaga lanzaba varias navegaciones solapadas y el router de Next (que descarta la navegación en vuelo al llegar otra y la mezcla con el server action `save` de su cola) perdía la última: la URL no cambiaba o la página se recargaba entera.
- Nueva pieza `lib/latestNavigation`: espera 150 ms a la última elección y navega de una en una. Mientras una navegación está en vuelo solo recuerda el último idioma pedido; al confirmarse (el `locale` del layout cambia) navega una sola vez al último si difiere de lo que se muestra. Una navegación que no se confirma en 5 s se da por perdida.
- `NextI18nProvider` la usa en el modo URL (una sola para toda la página: el layout `[lang]` se remonta al cambiar de idioma). El modo cookie no cambia.

## Capabilities

### Modified Capabilities
- `i18n-package`

## Impact

`project/libs/packages/i18n` (`lib/latestNavigation`, `NextI18nProvider`) y sus pruebas. Fuera de alcance: cambios en las apps de ejemplo, en la cola de guardados o en el modo cookie.
