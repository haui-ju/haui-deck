## Why

A veces una variable insertada debe mostrarse con un componente (negrita, enlace) y no como texto plano. Fer propuso un renderer en el lugar de cada `{variable}`.

## What Changes

- `t.rich(clave, datos, renderers)`: los datos son los de `t`; un renderer por variable recibe su texto y se usa en cada lugar donde aparece; la variable sin renderer se inserta como texto; devuelve un nodo de React. Los renderers solo pueden ser de variables del texto (`{value}` en reglas numéricas).
- `I18n.parts` (pura) devuelve el texto partido en trozos y variables; el hook los convierte en nodos. `useSyncExternalStore` pasa a ser compatible con render en servidor.
- `install` copia también la prueba del hook y avisa de `react-dom`.
- `i18n.md` documenta `t.rich`.

## Features

Precisa F2.12 (MVP2, adelantada).

## Out of scope

- Etiquetas dentro del texto (`<link>…</link>`), formato de fechas, números y monedas, reglas combinadas y categorías de plural: no se eligieron.
