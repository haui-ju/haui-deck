## Why

F4.15: el paquete solo sirve a React + Vite. En Next los componentes cliente también se renderizan en el servidor, el servidor tiene que conocer el idioma antes de enviar el HTML y no puede escribir cookies. Este change agrega las entradas de Next al mismo paquete y una app de prueba que lo valida de verdad.

## What Changes

- Entrada `/next` (servidor): `loadI18n(config)` decide el idioma por petición (`resolve` con `resolveTimeout` → cookie → `Accept-Language` → `defaultLocale`), carga el diccionario y devuelve `{ locale, locales, defaultLocale, dictionary, cookie, save }`; `getT(config)` devuelve la función de traducción para server components. Una respuesta tardía de `resolve` se descarta.
- Entrada `/next/client` (cliente): `I18nProvider` recibe lo que devuelve `loadI18n` (`{...i18n}`); `setLocale` llama a `save` (server action), escribe la cookie y hace `router.refresh()`; si `save` falla no cambia nada y devuelve `false`; corrige la cookie al montar si el backend devolvió otro idioma.
- En Next, `persist.storage` debe ser una cookie: `loadI18n` lanza un error claro si no lo es.
- `useT` y `useLocale` pasan a depender de un contrato `I18nInstance` (la clase `I18n` lo cumple), para que el provider de Next use el mismo camino.
- tsdown: entradas `next` y `next-client` (esta con `'use client'`); `exports` y `peerDependenciesMeta` con `next` opcional.
- `project/usage/nextjs`: app mínima con App Router (server component con `getT`, client component con `useT` y selector de idioma, server action `saveLocale`) generada con `/deck-front-i18n init --next`.
- Se corrigen `i18n.usage.md` (el campo se llama `dictionary`) y `docs/ROADMAP.md` (F4.15 ✅).

## Capabilities

### Modified Capabilities
- `i18n-package`: entradas `/next` y `/next/client`

## Impact

`project/react/packages/i18n`, `project/usage/nextjs` (nuevo), `docs/ROADMAP.md`, `i18n.usage.md`.

## Out of scope

- Rutas con el idioma en la URL (`/es/productos`), fechas y números (`Intl`), RTL.
- Mandar al cliente solo los diccionarios de la ruta (hoy viaja el diccionario completo del idioma).
- Publicar el paquete.
- Plan B `onSave` como prop del provider: solo se hace si la prueba demuestra que Next no deja pasar el server action por `loadI18n`.
