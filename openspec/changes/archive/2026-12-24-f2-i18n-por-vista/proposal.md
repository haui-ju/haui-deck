## Why

Con el diccionario en el ámbito más bajo cada sección tenía su propia carpeta `i18n/` (4 elementos por sección), una pantalla se revisaba en pedazos y las secciones de una vista casi nunca se mueven por separado. Fer eligió que la unidad de traducción sea lo que viaja junto.

## What Changes

- El diccionario vive en la vista (`views/<feature>/i18n/`, o `views/<dominio>/<feature>/i18n/`), compartido por sus secciones con claves agrupadas por sección (`header.title`, `list.empty`); solo los componentes de app y los comunes llevan el suyo; el componente raíz, `src/i18n/`.
- Test de arquitectura `i18n-scope` (instalado por `/deck-front-i18n`): falla si hay un `i18n/` fuera de esos lugares (por ejemplo dentro de una sección). Se omite sin `libs.i18n`.
- `apply` descarta del lock los ámbitos cuyo diccionario principal ya no existe.
- `i18n.md` y el árbol de ejemplo de `architecture.md` lo reflejan; la app de ejemplo migra a un diccionario de vista.

## Features

Precisa F2.10 y F2.11.

## Out of scope

- Mover diccionarios existentes automáticamente (se migran a mano o con la skill).
