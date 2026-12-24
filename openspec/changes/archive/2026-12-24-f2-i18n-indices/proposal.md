## Why

Al revisar el diseño del i18n aparecieron tres huecos: una corrección a mano que borra un `{valor}` pasaba sin aviso, el `index.ts` de un ámbito podía no existir (con un solo idioma `apply` nunca corre) o quedar viejo al cambiar los idiomas, y los archivos de un idioma quitado del config quedaban huérfanos sin que nadie lo dijera.

## What Changes

- `status` incluye `invalid` por ámbito e idioma (traducciones existentes que perdieron un `{valor}` o una regla), los `indexes` que faltan o están viejos y los `orphans`.
- Comando `index`: regenera los `index.ts` de cada ámbito de forma determinista, también con un solo idioma.
- `check` falla si hay claves pendientes, traducciones inválidas o índices faltantes o viejos; los huérfanos se informan sin fallar.
- `SKILL.md` indica qué hacer con cada caso.

## Features

Precisa F2.11 (MVP2, adelantada).

## Out of scope

- Borrar automáticamente los archivos huérfanos (se pregunta).
- Detectar texto literal en el JSX (queda como propuesta).
