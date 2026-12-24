## Why

La regla de i18n exige que no haya texto de interfaz literal en el JSX, pero nada lo comprobaba y dependía de que no se olvidara. Era lo último que faltaba para dar el i18n por cerrado.

## What Changes

- Test de arquitectura `i18n-literals` (plantilla en `deck-front-i18n`, instalada por `install` en `tests/architecture/`): con `libs.i18n` activo falla si un `.tsx` tiene texto literal con letras en un elemento, en una expresión hija (`&&`, plantilla de texto) o en `aria-label`, `aria-description`, `aria-placeholder`, `placeholder`, `title` o `alt`; se omite si no hay `libs.i18n`.
- No cuentan los textos sin letras (`×`, `45%`), las clases, los `data-*` ni las comparaciones.
- Configuración opcional `libs.i18n.literals { allow, ignore }` (textos permitidos y prefijos de ruta ignorados), validada.
- `install` avisa en `warnings` si falta `tests/architecture/support.ts` (depende de `deck-front-tooling`).
- `i18n.md` documenta qué se revisa y cómo excluir.

## Features

Cierra F2.10–F2.12 (MVP2, adelantadas).

## Out of scope

- Detectar textos literales en props personalizadas (`label="…"`) o en `.ts` fuera de JSX.
- Detectar textos en idiomas concretos: cualquier cadena con letras cuenta.
