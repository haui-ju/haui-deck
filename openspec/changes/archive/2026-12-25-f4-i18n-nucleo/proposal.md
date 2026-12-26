## Why

F4.15: el i18n actual es una clase estática con un store global, un diccionario por vista con su `index.ts` y `useT(bundle)`. No sirve para Next (los componentes cliente también se renderizan en el servidor y compartirían el idioma entre peticiones), obliga a un archivo por vista y no deja que el backend decida el idioma. Este change construye el núcleo nuevo y el lado React; el generador (skill) y Next van en los changes siguientes.

## What Changes

- `@haui-ju/i18n` (en `project/react/packages/i18n`) se reescribe: `createI18n({ locales, defaultLocale, loaders, resolve, resolveTimeout, persist, detect, htmlLang, onError })` devuelve una instancia con `ready`, `getLocale`, `setLocale`, `applyLocale`, `subscribe`; `loadScopes` junta los diccionarios por prefijo.
- El backend manda: `resolve` lee el idioma, `persist.save` lo guarda y `persist.storage` (`cookie`, `localStorage`, `sessionStorage`, con `name` y `maxAge`) es la caché local; sin `persist` no se guarda nada. Un `save` que falla no rompe la app ni cambia el idioma.
- Entrada `/react`: `I18nProvider`, `useT()` sin argumentos con claves tipadas y prefijadas por carpeta (vía `Register`) y `t.rich`, y `useLocale()`.
- Una variable que falta se pinta vacía (hoy deja `{name}`).
- `project/usage/react` pasa a una app mínima con 3 vistas de ejemplo que usa el paquete con `link:`; su `generated.ts` se escribe a mano porque el generador llega en `f4-i18n-skill`.
- Se regulariza lo hecho antes de este change: `project/libs` vacío y listo, la app en `project/usage/react`, el backend de prueba retirado; el `pnpm test` de la raíz vuelve a pasar y las specs dejan de nombrar `arrow` y `react-app`.

## Capabilities

### New Capabilities
- `i18n-package`: comportamiento del paquete `@haui-ju/i18n` (núcleo y `/react`)

### Modified Capabilities
- `core-add`: el catálogo de `project/libs` puede estar vacío; el listado ya no promete `api`, `arrow` e `i18n`

## Impact

`project/react`, `project/libs`, `project/usage/react`, `tests/` de la raíz, `openspec/specs/core-add`, `docs/ROADMAP.md` (F4.15 sigue ⬜ hasta `f4-i18n-next`).

## Out of scope

- La skill `deck-front-i18n`, el generador de `generated.ts`, las plantillas y los cambios a las reglas (`f4-i18n-skill`).
- Las entradas `/next` y `/next/client` y `usage/nextjs` (`f4-i18n-next`).
- Que `/deck-core-add` instale `i18n` desde `project/react` (va con la skill).
- Publicar el paquete; rutas con el idioma en la URL; fechas, números y RTL.
