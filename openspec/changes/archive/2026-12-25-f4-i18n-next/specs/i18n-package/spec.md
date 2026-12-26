## MODIFIED Requirements

### Requirement: Entradas del paquete
`@haui-ju/i18n` SHALL exponer la entrada `.` (`createI18n`, `loadScopes` y los tipos, sin importar `react` ni `next`), `/react` (`I18nProvider`, `useT`, `useLocale`), `/next` (`loadI18n`, `getT`) y `/next/client` (`I18nProvider`), con `next` como peer opcional, y `dist/react.mjs` y `dist/next-client.mjs` MUST empezar con `'use client'`.

#### Scenario: Núcleo sin React
- **WHEN** se compila la entrada `.`
- **THEN** `dist/index.mjs` no importa `react` ni `next`

#### Scenario: Entrada de cliente
- **WHEN** se ejecuta `pnpm build` en `project/react/packages/i18n`
- **THEN** la primera línea de `dist/react.mjs` y de `dist/next-client.mjs` es `'use client'`

#### Scenario: Entrada de servidor
- **WHEN** se compila la entrada `/next`
- **THEN** `dist/next.mjs` no empieza con `'use client'` e importa `next/headers`

## ADDED Requirements

### Requirement: Idioma por petición en Next
`loadI18n(config)` SHALL decidir el idioma de la petición en este orden: `resolve()` con `resolveTimeout` (un idioma válido manda; `undefined` o `null` sigue; un idioma inexistente, un error o el tiempo agotado dan `defaultLocale` sin mirar la cookie), la cookie de `persist.storage`, `Accept-Language` (con `detect` distinto de `false`) y `defaultLocale`; SHALL cargar el diccionario de ese idioma y devolver `{ locale, locales, defaultLocale, dictionary, cookie: { name, maxAge }, save }`, y MUST lanzar un error claro si `persist.storage` no es una cookie.

#### Scenario: El backend manda
- **WHEN** `resolve` devuelve `en` y la cookie dice `es`
- **THEN** `locale` es `en`

#### Scenario: Sin sesión
- **WHEN** `resolve` devuelve `undefined` y la cookie dice `en`
- **THEN** `locale` es `en`

#### Scenario: Navegador
- **WHEN** no hay `resolve` ni cookie y `Accept-Language` es `en-US,en;q=0.9`
- **THEN** `locale` es `en`

#### Scenario: Backend lento o roto
- **WHEN** `resolve` tarda más que `resolveTimeout` o lanza un error
- **THEN** `locale` es `defaultLocale` aunque la cookie diga otro

#### Scenario: Sin cookie
- **WHEN** `persist.storage` es `localStorage`
- **THEN** `loadI18n` lanza un error que dice que en Next el `storage` debe ser una cookie

### Requirement: Traducción en server components
`getT(config)` SHALL devolver la función de traducción (`t` y `t.rich`) del idioma de la petición, con las mismas claves tipadas que `useT`, compartiendo el resultado de `loadI18n` de la misma petición.

#### Scenario: Texto en servidor
- **WHEN** un server component llama a `await getT(config)` y luego `t('products.header.title')`
- **THEN** devuelve el texto en el idioma de la petición

### Requirement: Provider de Next
El `I18nProvider` de `/next/client` SHALL repartir por contexto lo que devuelve `loadI18n`; `setLocale` SHALL llamar a `save`, escribir la cookie y ejecutar `router.refresh()`, devolviendo `true`; si `save` falla SHALL devolver `false` sin escribir la cookie ni refrescar; `applyLocale` SHALL escribir la cookie y refrescar sin llamar a `save`; y al montar SHALL corregir la cookie si difiere del idioma recibido.

#### Scenario: Cambio de idioma
- **WHEN** el usuario elige `en`
- **THEN** se llama a `save('en')`, la cookie queda en `en` y se ejecuta `router.refresh()`

#### Scenario: `save` falla
- **WHEN** `save` rechaza
- **THEN** `setLocale` devuelve `false`, la cookie no cambia y no se refresca

#### Scenario: Otro dispositivo
- **WHEN** el servidor recibe `locale` `en` por `resolve` y la cookie dice `es`
- **THEN** al montar el provider la cookie pasa a `en`
