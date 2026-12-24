## Why

Con carga bajo demanda, al cambiar de idioma el texto seguía en el idioma principal hasta que el nuevo terminaba de descargar (y al pasar entre dos idiomas no principales se veía el principal por un instante). Al arrancar con un idioma guardado distinto del principal pasaba lo mismo.

## What Changes

- `I18n.define` registra cada diccionario; `await I18n.setLocale(x)` carga el idioma nuevo en todos los registrados antes de cambiar (el último pedido gana) y solo entonces notifica; los fallos de carga no bloquean el cambio.
- `I18n.ready()` carga el idioma guardado y `main.tsx` lo espera antes del primer render.
- `i18n.md` documenta la carga y la salvedad de las rutas perezosas.

## Features

Precisa F2.12 (MVP2, adelantada).

## Out of scope

- Precargar diccionarios de vistas que todavía no se han importado.
