## Context

`i18n.usage.md` (secciones 5–8) es el diseño. Supuestos sin probar que este change valida en `usage/nextjs`: `router.refresh()` vuelve a ejecutar el layout; el server action de `persist.save` viaja como prop desde `loadI18n`; tsdown conserva `'use client'`; el peso del HTML.

## Decisions

- **Sin instancia global en el servidor.** `loadI18n` está envuelta en `cache` de React con la config como clave (el objeto `i18nConfig` es constante del módulo): `getT` y el layout comparten el resultado de la misma petición y la siguiente empieza de cero.
- **El provider de Next no usa `I18n`.** La clase tiene store, `ready` y cargadores; en Next el servidor ya decidió y cargó todo. El provider arma un `I18nInstance` a partir de las props con `useMemo`: cada cambio de props (tras `router.refresh()`) crea otro valor de contexto y repinta. `subscribe` es un no-op porque el cambio llega por props.
- **Contrato `I18nInstance`** (`locales`, `defaultLocale`, `getLocale`, `getDictionary`, `subscribe`, `setLocale`, `applyLocale`) en `i18n.type.ts`; `useI18n`, el contexto y el `I18nProvider` de `/react` lo usan en vez de la clase.
- **Piezas compartidas extraídas** (sin cambiar comportamiento, cubiertas por los 39 tests): `withTimeout`, `matchLocale` y `loadLocale` en `lib/`, más `cookieOf` en `createPersist` para saber nombre y `maxAge` de la cookie.
- **Cookie obligatoria.** El servidor solo puede leer cookies; con otro `storage`, `loadI18n` falla pronto y claro.
- **Nombre `dictionary`** en lugar de `scopes` para lo que devuelve `loadI18n`: es el diccionario ya unido y plano del idioma elegido.
- **React duplicado con `link:`.** Se resuelve en `usage/nextjs` con un alias de `react` en la config de Next; si no alcanza, `file:`.

## Risks

- Si el server action no viaja por `loadI18n`, se aplica el plan B (`onSave`) y se documenta.
- Todo el diccionario del idioma va en el HTML: aceptable para el piloto, anotado fuera de alcance.
