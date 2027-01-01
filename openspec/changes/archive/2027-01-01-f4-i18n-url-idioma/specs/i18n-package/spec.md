## MODIFIED Requirements

### Requirement: Entradas del paquete
`@haui-ju/i18n` SHALL exponer la entrada `.` (`createI18n`, `loadScopes` y los tipos, sin importar `react` ni `next`), `/react` (`I18nProvider`, `useT`, `useLocale`), `/next` (`loadI18n`, `getT`, `localeParams`, `alternates`), `/next/client` (`I18nProvider`, `Link`, `useLocalePath`) y `/next/proxy` (`createI18nProxy`, `i18nMatcher`), con `next` como peer opcional, y `dist/react.mjs` y `dist/next-client.mjs` MUST empezar con `'use client'`.

#### Scenario: Núcleo sin React
- **WHEN** se compila la entrada `.`
- **THEN** `dist/index.mjs` no importa `react` ni `next`

#### Scenario: Entrada de cliente
- **WHEN** se ejecuta `pnpm build` en `project/libs/packages/i18n`
- **THEN** la primera línea de `dist/react.mjs` y de `dist/next-client.mjs` es `'use client'`

#### Scenario: Entrada de servidor
- **WHEN** se compila la entrada `/next`
- **THEN** `dist/next.mjs` no empieza con `'use client'` e importa `next/headers`

#### Scenario: Entrada del proxy
- **WHEN** se compila la entrada `/next/proxy`
- **THEN** `dist/next-proxy.mjs` no empieza con `'use client'`, importa `next/server` y no importa `next/headers`

### Requirement: Idioma por petición en Next
`loadI18n(config)` SHALL decidir el idioma de la petición, normalizando el idioma de `resolve` y el de la cookie (sin distinguir mayúsculas y por idioma base), en este orden: `resolve()` con `resolveTimeout` (un idioma válido manda; `undefined`, `null`, un error o el tiempo agotado siguen; un idioma inexistente da `defaultLocale` sin mirar la cookie), la cookie de `persist.storage`, `Accept-Language` (ordenado por `q`; SHALL ignorar `q=0` y valores de `q` no numéricos y tolerar espacios, como `es; q=0.5`) (con `detect` distinto de `false`) y `defaultLocale`; SHALL llamar a `onError` cuando `resolve` falla o vence el tiempo, descartar la respuesta tardía, cargar el diccionario de ese idioma y devolver `{ locale, locales, defaultLocale, dictionary, cookie: { name, maxAge }, save }`, y MUST lanzar un error claro si `persist.storage` no es una cookie. Con `routing` en la config el idioma SHALL salir solo de `routing.url()` (ver «Idioma en la URL (Next)»).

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
- **WHEN** `resolve` tarda más que `resolveTimeout` o lanza un error y la cookie dice `en`
- **THEN** `locale` es `en` y `onError` recibe el error (o uno que nombra `resolveTimeout`)

#### Scenario: Backend lento sin cookie
- **WHEN** `resolve` tarda más que `resolveTimeout`, no hay cookie y `Accept-Language` es `en-US`
- **THEN** `locale` es `en`; con `detect` en `false`, `locale` es `defaultLocale`

#### Scenario: Sin cookie
- **WHEN** `persist.storage` es `localStorage`
- **THEN** `loadI18n` lanza un error que dice que en Next el `storage` debe ser una cookie

#### Scenario: Normalización
- **WHEN** la cookie dice `EN` o `resolve` devuelve `en-US` con `locales` `['es','en']`
- **THEN** `locale` es `en`

#### Scenario: Accept-Language con q cero
- **WHEN** `Accept-Language` es `en;q=0, es;q=0.8` y no hay `resolve` ni cookie
- **THEN** `locale` es `es`

#### Scenario: Accept-Language con espacio
- **WHEN** `Accept-Language` es `es; q=0.5, en; q=0.9`
- **THEN** `locale` es `en`

#### Scenario: Sin routing
- **WHEN** la config no trae `routing`
- **THEN** `loadI18n` decide el idioma como arriba y devuelve `routing` en `false`

### Requirement: Provider de Next
El `I18nProvider` de `/next/client` SHALL repartir por contexto lo que devuelve `loadI18n`; `setLocale` SHALL llamar a `save`, escribir la cookie y ejecutar `router.refresh()` (con `routing`, ver «Idioma en la URL (Next)»), devolviendo `true`; si `save` falla SHALL devolver `false` sin escribir la cookie ni refrescar; `applyLocale` SHALL escribir la cookie y refrescar sin llamar a `save`; y al montar SHALL corregir la cookie si difiere del idioma recibido.

#### Scenario: Cambio de idioma
- **WHEN** el usuario elige `en`
- **THEN** se llama a `save('en')`, la cookie queda en `en` y se ejecuta `router.refresh()`

#### Scenario: `save` falla
- **WHEN** `save` rechaza
- **THEN** `setLocale` devuelve `false`, la cookie no cambia y no se refresca

#### Scenario: Otro dispositivo
- **WHEN** el servidor recibe `locale` `en` por `resolve` y la cookie dice `es`
- **THEN** al montar el provider la cookie pasa a `en`

## ADDED Requirements

### Requirement: Idioma en la URL (Next)
Con `routing: { url, param? }` en `NextConfig`, `loadI18n` y `getT` SHALL tomar el idioma de `routing.url()` (el getter de `next/root-params`), comparado tal cual con `locales` (`EN` o `en-US` no son idiomas), sin llamar a `resolve` y sin leer cookies ni cabeceras, de modo que la página pueda generarse estática; un idioma que no está en `locales` o `undefined` MUST responder 404 con `notFound()`. `loadI18n` SHALL devolver `routing: true` y `dir`. `localeParams(config)` SHALL devolver `[{ [param]: locale }, …]` (con `param` por defecto `lang`) para `generateStaticParams`. En el cliente, con `routing`, `setLocale` SHALL llamar a `save`, escribir la cookie y ejecutar `router.replace` a la misma ruta, query y hash con el idioma nuevo, sin `router.refresh()`; si `save` falla SHALL devolver `false` sin navegar; un idioma que no está en `locales` SHALL devolver `false` sin navegar.

#### Scenario: Idioma de la URL
- **WHEN** `routing.url()` devuelve `en` y `resolve` devolvería `es`
- **THEN** `locale` es `en`, `resolve` no se llama y no se leen cookies ni cabeceras

#### Scenario: Idioma inexistente
- **WHEN** `routing.url()` devuelve `xx`, `EN` o `undefined`
- **THEN** `loadI18n` llama a `notFound()`

#### Scenario: Parámetros estáticos
- **WHEN** `locales` es `['es','en']` y `routing.param` no se indica
- **THEN** `localeParams(config)` devuelve `[{ lang: 'es' }, { lang: 'en' }]`

#### Scenario: Cambio de idioma con la URL
- **WHEN** el usuario está en `/es/about?tab=1#top` y elige `en`
- **THEN** se llama a `save('en')`, la cookie queda en `en` y se ejecuta `router.replace('/en/about?tab=1#top')` sin `router.refresh()`

#### Scenario: Cambio fallido con la URL
- **WHEN** `save` rechaza con `routing` activo
- **THEN** `setLocale` devuelve `false` y no se navega

### Requirement: Proxy de idioma
`createI18nProxy(config)` de `/next/proxy` SHALL devolver el `proxy` de Next 16 que, si la ruta empieza con un idioma de `locales` (exacto), `_next`, `api` o un archivo con extensión, continúa, y en otro caso redirige (307) a `/<idioma><ruta><query>`. El idioma SHALL ser el de la cookie de `persist` si está en `locales`, luego el de `Accept-Language` (por `q`, ignorando `q=0`; salvo `detect: false`) y por último `defaultLocale`, y MUST salir siempre de `locales`, nunca de un dato de la petición. La ruta MUST reducirse a una sola `/` inicial para que el destino nunca sea otro host (`//evil.com` termina en `/<idioma>/evil.com`). La redirección SHALL llevar `Cache-Control: private, no-store` y `Vary: Cookie, Accept-Language`. El proxy MUST NOT llamar a `resolve`, y SHALL recibir solo `locales`, `defaultLocale`, `persist` y `detect` (`ProxyConfig`) porque `next/root-params` no existe en el proxy. `i18nMatcher` SHALL ser el texto del `matcher` para copiar en `proxy.ts`.

#### Scenario: Con idioma
- **WHEN** la ruta es `/en/about`
- **THEN** el proxy continúa sin redirigir

#### Scenario: Por cookie
- **WHEN** la ruta es `/`, la cookie dice `en` y `Accept-Language` es `es`
- **THEN** redirige (307) a `/en`

#### Scenario: Por Accept-Language
- **WHEN** la ruta es `/about?x=1`, no hay cookie y `Accept-Language` es `fr, en;q=0.8`
- **THEN** redirige a `/en/about?x=1`

#### Scenario: Por defecto
- **WHEN** no hay cookie válida ni `Accept-Language` que coincida
- **THEN** redirige a `/<defaultLocale><ruta>`

#### Scenario: Archivos y rutas internas
- **WHEN** la ruta es `/_next/static/a.js`, `/api/x` o `/favicon.ico`
- **THEN** el proxy continúa sin redirigir

#### Scenario: Sin redirección abierta
- **WHEN** la ruta es `//evil.com/x`
- **THEN** la redirección apunta al mismo host, a `/<idioma>/evil.com/x`

#### Scenario: La redirección no se cachea
- **WHEN** el proxy redirige
- **THEN** la respuesta lleva `Cache-Control: private, no-store` y `Vary: Cookie, Accept-Language`

### Requirement: Enlaces y metadatos por idioma
`localePath(locale, path)`, `stripLocale(locales, path)` y `swapLocale(locales, locale, path)` SHALL construir rutas que empiezan siempre con una sola `/` (o `/<locale>`), conservando query y hash, sin depender de Next. El `Link` de `/next/client` SHALL envolver `next/link` y anteponer el idioma activo (o el de su prop `locale` si está en `locales`), dejando intactas las direcciones con esquema (`https:`, `mailto:`) y tratando `//host` como ruta interna. `alternates(config, path)` SHALL devolver `{ canonical, languages }` con rutas relativas al idioma de la petición y una entrada por idioma más `x-default` apuntando a `defaultLocale`.

#### Scenario: Ruta con idioma
- **WHEN** se llama `localePath('en', '/about?tab=1#top')`
- **THEN** devuelve `/en/about?tab=1#top`; con `/` devuelve `/en`

#### Scenario: Ruta sospechosa
- **WHEN** se llama `localePath('en', '//evil.com')` o `swapLocale(locales, 'en', '/es//evil.com')`
- **THEN** devuelven `/en/evil.com`

#### Scenario: Quitar el idioma
- **WHEN** se llama `stripLocale(['es','en'], '/en/about?x=1')`
- **THEN** devuelve `/about?x=1`, y `/es` devuelve `/`

#### Scenario: Link con idioma
- **WHEN** el idioma activo es `en` y se renderiza `<Link href="/about">`
- **THEN** el `href` es `/en/about`; con `locale="es"` es `/es/about`; con `https://example.com` no cambia

#### Scenario: Alternates
- **WHEN** el idioma de la URL es `en`, `locales` es `['es','en']`, `defaultLocale` es `es` y se llama `alternates(config, '/about')`
- **THEN** devuelve `canonical` `/en/about` y `languages` `{ es: '/es/about', en: '/en/about', 'x-default': '/es/about' }`
