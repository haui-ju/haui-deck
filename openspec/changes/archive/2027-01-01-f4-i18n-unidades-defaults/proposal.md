## Why

F4.42. Fer detectó que el JSDoc de `createI18n` no muestra los valores por defecto al escribir cada opción, que el 1500 está repetido, y que `resolveTimeout` está en milisegundos pero `maxAge` en segundos (`maxAge: 20` son 20 segundos), lo que confunde. Decisión de Fer: **todo en milisegundos**. Además `resolveTimeout` (crítico: retrasa el primer pintado) no aparece en el `config.ts` que crea `/deck-front-i18n init`.

## What Changes

- **BREAKING** `persist.maxAge` (y `storage.maxAge`) pasa a milisegundos; al escribir la cookie se convierte a segundos (`max-age`). El valor por defecto sigue siendo un año (`31_536_000_000` ms). Las formas inválidas siguen sin compilar.
- JSDoc con `@default` (y la unidad en el texto) en cada campo de `Config`, `NextConfig`, `StorageSpec`/`Persist`; los valores por defecto viven en un solo módulo (`lib/defaults`) que usan `I18n`, `loadI18n` y `createPersist`.
- `/deck-front-i18n init` escribe `resolveTimeout: 1_500` y `loadTimeout: 5_000` (valores por defecto, explícitos) en `config.ts` de Vite y de Next (este último sin `loadTimeout`, que no aplica en servidor), y `persist.storage` de Next con el `maxAge` por defecto en ms si la plantilla lo incluye.
- `usage/react` y `usage/nextjs`: `maxAge: 20` de prueba pasa a milisegundos (`20_000`) y se documenta en su README.

## Capabilities

### Modified Capabilities
- `i18n-package`, `front-i18n`

## Impact

`project/libs/packages/i18n` (tipos, `createPersist`, `I18n`, `loadI18n`, `NextI18nProvider`/`createNextInstance` si leen `maxAge`), `suit/front/deck-front-i18n/scripts/i18n.mjs` (plantillas de `init`), `suit/front/deck-front-rules/assets/rules/i18n.md`, `project/usage/{react,nextjs}` (config). Depende de `f4-i18n-respaldo-tiempos` (introduce `loadTimeout`) y de `f4-i18n-bundle-por-idioma` (ambos tocan `i18n.mjs`).
