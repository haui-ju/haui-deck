## Why

F4.84. La ronda 2 de pruebas de ruptura encontró fallos en `deck-front-i18n`: las escrituras siguen enlaces simbólicos fuera del proyecto, el enmascarado de código se rompe con plantillas anidadas, `locales` y `defaultLocale` se leen del primer `locales:` del archivo, las claves de `Object.prototype` se confunden con datos del lock, dos carpetas pueden dar el mismo prefijo, `routing` anidado cambia el modo, una anidación muy profunda agota la pila, `satisfies` sin `;` se come el resto del archivo, CRLF se convierte a LF y las claves Unicode sin comillas se rechazan.

## What Changes

- Toda escritura del script (diccionarios, locks, `generated.ts`, bundles, `proxy.ts`, `locale.map.ts`, respaldos de `tidy`, archivos de `init` y de `add-broadcast-channel`) resuelve enlaces simbólicos y se rechaza con un error JSON si saldría de la app (o del proyecto, en un Turborepo) antes de escribir.
- `maskCode` sigue las plantillas anidadas (`${ … }`); `add-broadcast-channel` vuelve a enmascarar tras insertar y, si las llaves no cuadran, rechaza con las ediciones a mano.
- `locales`, `defaultLocale` y `routing` se leen solo del primer nivel del argumento de `createI18n({…})` / `createI18nProxy({…})` (o del objeto `i18nConfig` de Next), sobre código enmascarado; `proxy.ts` se reescribe en esas mismas posiciones.
- Las claves de `Object.prototype` salen como `pending`; una clave `__proto__` en un diccionario es un error claro y una carpeta `__proto__` genera `['__proto__']:` en `generated.ts`.
- Dos carpetas con el mismo prefijo de ámbito detienen `check`, `status`, `generate` y `apply` nombrándolas.
- Tope de anidación de 200 niveles (error con archivo y línea); `satisfies` se lee como expresión de tipo; CRLF se conserva; claves con identificadores Unicode se aceptan y getters, métodos y propiedades abreviadas se rechazan con mensaje claro.

## Capabilities

### Modified Capabilities
- `front-i18n`

## Impact

`suit/front/deck-front-i18n` (`scripts/i18n.mjs`, `SKILL.md`), `tests/front-rules/i18n.test.mjs`, `docs/ROADMAP.md` (F4.84, ya existe). Fuera de alcance: `haui-config.mjs` (otro change agrega su `assertRealInside`), otras skills y los paquetes `@haui-ju/*`.
