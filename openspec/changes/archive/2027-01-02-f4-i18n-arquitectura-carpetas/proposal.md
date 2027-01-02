## Why

F4.70. Las carpetas internas de `@haui-ju/i18n` no siguen la regla de ámbito (ancestro común más bajo): `src/lib/` tiene 30 carpetas (el límite de fallo son 20), `lib/createNextInstance` y `lib/nextSync` importan de `next/` (una `lib` solo importa de `lib`), hay piezas que solo usa Next sueltas en `lib/`, y el tipo compartido del paquete vive dentro de la clase `I18n`.

## What Changes

- Las piezas que solo usa `NextI18nProvider` bajan a `components/NextI18nProvider/lib/` (`createNextInstance`, `nextSync`, `latestNavigation`, `notFoundPage`, `swapLocale`); `preferredLocale` (con `acceptedTags` como archivo) baja a `next/lib/`; `validatePersist` pasa a archivo de `validateBase`; `isPlainObject` y `createLocaleStore` pasan a archivos.
- `createPersist` sube de `lib/i18n/persist/` a `lib/createPersist/` (8 consumidores fuera de `lib/i18n`).
- Tipos compartidos a `src/types/` (`i18n.type.ts`, `next.type.ts`); `blockCookies` (ayuda de pruebas de 4 ramas) a `src/__test__/`.
- `lib/` se agrupa por tema en `locale/`, `translation/`, `sync/` y `validation/` (solo así baja de 23 a 9).
- Alias nuevo `@typings/*` (tsconfig y vitest) para los tipos.
- Sin cambios de código ni de comportamiento; solo rutas e imports. La API pública, `exports` de `package.json` y las entradas de `tsdown.config.ts` no cambian.

## Capabilities

### Modified Capabilities

Ninguna: la estructura interna no es comportamiento verificable, así que no hay delta de `specs/`.

## Impact

`project/libs/packages/i18n/src`, `tsconfig.json` y `vitest.config.ts` del paquete; `docs/usage/i18n.usage.md` (árbol de carpetas) y `docs/ROADMAP.md`. Fuera de alcance: cambiar lógica, la API pública, las apps de `usage` y el resto de paquetes (`api`, `query`).
