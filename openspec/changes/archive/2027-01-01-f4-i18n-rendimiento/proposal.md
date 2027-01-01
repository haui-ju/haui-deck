## Why

F4.48. Medido con un microbenchmark (1 000 000 de llamadas): `t('hi', { name, n })` cuesta ~320 ns y `t()` con reglas numéricas ~400 ns; el relleno de `{valor}` con un regex por llamada pesa casi todo (~320 ns frente a ~49 ns con la plantilla ya compilada). Además cada `useT('ámbito')` crea su propio traductor (con cierres y `Object.assign`) y su identidad cambia entre componentes, lo que impide usar `t` como dependencia estable.

## What Changes

- `Translate`: cada texto se compila una vez a partes (texto y `{nombre}`) y se guarda en una caché; `fill` y `parts` usan las partes. Las claves de reglas numéricas de cada entrada se analizan una vez (caché por objeto de entrada).
- `useT` comparte un traductor por diccionario y ámbito (`WeakMap` por diccionario → `Map` por ámbito): el mismo `t` en todos los componentes hasta que cambie el idioma.
- Sin cambios de API ni de comportamiento visible: las salidas son idénticas.

## Capabilities

### Modified Capabilities
- `i18n-package`

## Impact

`project/libs/packages/i18n/src/lib/translate`, `lib/richTranslator`, `lib/scopedTranslator`, `hooks/useT.ts` y sus pruebas; changeset.
