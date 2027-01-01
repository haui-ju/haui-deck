## Why

F4.61. La campaña adversarial sobre `@haui-ju/i18n` (unas 350 sondas a la API y 127 casos de navegador) encontró fallos graves en casos límite: cookies bloqueadas que rompen `setLocale` y desmontan Next, `ready()` que cuelga con el loader del idioma por defecto lento, idioma inicial pintado con claves si su loader falla, la elección del usuario pisada por `applyLate` o por `ready()`, timeouts y `maxAge` sin validar, un `save` colgado que bloquea todo, `t()` que lanza con diccionarios malos, y en Next un proxy que trata `/user/john.doe` como archivo y prefija `/.well-known`, y un `Link` que convierte `#faq` en `/es#faq`.

## What Changes

- Escribir la cookie nunca lanza (React, `createNextInstance`, `NextI18nProvider`).
- Cargas deduplicadas (`Map<Locale, Promise<Dictionary>>`); sin recarga ni espera repetida cuando el inicial es el por defecto; si el loader del por defecto no responde en `loadTimeout`, `ready()` termina igual (diccionario vacío, reportado) y se aplica cuando llegue.
- El idioma inicial cuyo loader falla cae a `defaultLocale`; `getDictionary` devuelve una constante congelada cuando no hay diccionario.
- `applyLate` y `start()` descartan su resultado si hubo un `setLocale` posterior (la elección del usuario gana); `setLocale` antes de `ready()` no se pisa.
- `loadTimeout` también en `setLocale`/`applyLocale`; nueva opción `saveTimeout` (ms, 10 000 por defecto) y un `save` colgado no bloquea los siguientes.
- `report()` protege `onError`.
- `t()`/`t.rich()` nunca lanzan: una entrada inválida devuelve la clave y se reporta; los loaders que devuelven algo que no es un objeto plano se reportan.
- Validación al crear (`createI18n`, `loadI18n`, `createI18nProxy`): `locales` no vacío y sin repetidos (copia congelada), `defaultLocale` en `locales`, un cargador por idioma (también en tipos: `Loaders` exige todos los `locales`), `resolveTimeout`/`loadTimeout`/`saveTimeout` enteros entre 1 y 2 147 483 647, `maxAge` finito y positivo; errores con mensaje claro.
- `setLocale`/`applyLocale` normalizan con `matchLocale` (`'EN'`, `'en-US'` → `en`); `matchLocale` prefiere la coincidencia exacta, luego escritura/región, luego el idioma base; ignora valores que no son texto.
- `Translate` usa solo claves propias del diccionario y `loadScopes` fusiona sin prototipo (`__proto__` no altera el resultado).
- Proxy: solo se omiten rutas con extensión de archivo conocida (lista), `/.well-known/` nunca se prefija; `Link` deja intactos los `href` que empiezan con `#` o `?`; mensajes de error que nombran a `Link`/`useLocalePath`.

## Capabilities

### Modified Capabilities
- `i18n-package`

## Impact

`project/libs/packages/i18n` (lib/i18n, persist, loadLocale, loadScopes, translate, matchLocale, withTimeout, next/*, proxy, components/Link, hooks) y sus pruebas; changeset. No cambia la regla `i18n.md` (el siguiente change la actualiza).
