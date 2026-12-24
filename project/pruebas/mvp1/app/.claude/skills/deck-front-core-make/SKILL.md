---
name: deck-front-core-make
description: >-
  Creates the core folder of one backend endpoint from its docs/endpoints
  markdown: service, React Query hook, types and mapper under
  core/<resource>/<version>/<action>.<method>/, following the project core
  standard. Use when the user runs /deck-front-core-make, or asks to implement,
  consume or wire an endpoint that already has its endpoint doc.
disable-model-invocation: true
argument-hint: "<ruta del doc .md | método ruta>"
allowed-tools: Read, Glob, Grep, Write, Edit, Bash(node *index-endpoints.mjs*), Bash(node *endpoint-find.mjs*)
---

# Deck core make

El `.md` del endpoint es el contrato: no se inventan campos que no estén ahí.

## Instructions

1. Resuelve el doc: `$ARGUMENTS` es su ruta, o `método ruta` y lo buscas con `endpoint-find.mjs`. Si no existe, responde `Ejecuta /deck-front-endpoint-doc` y para.
2. Lee `.haui-deck/config.json` si existe (`paths.core`, `paths.endpointDocs`); si no, usa `src/core` y `docs/endpoints`. Lee el doc completo.
3. Decide `<resource>`, `<version>` y `<action>` según la regla `core.md` (ejemplos en [references/templates.md](references/templates.md)). Si el recurso/versión ya existe, reutiliza su carpeta y `keys`; si la carpeta ya pertenece a un path distinto, pregunta antes de crear nada.
4. Si ya hay una carpeta que llama ese `método ruta` (`endpoint-find.mjs`), no la dupliques: indícalo y para.
5. Si el proyecto no tiene `lib/api`, cópiala de `${CLAUDE_SKILL_DIR}/assets/lib/api/index.ts.tmpl` a `lib/api/index.ts` (ruta de `lib/` del proyecto, sin el sufijo `.tmpl`) antes de crear el service.
6. Crea `core/<resource>/<version>/<action>.<method>/` con las plantillas de [references/templates.md](references/templates.md): `service`, `query` (GET) o mutación (POST/PUT/PATCH/DELETE), `type`, `mapper`.
   - El service llama `Api.<método>('<path literal con versión>')`: de ahí saca la traza el índice.
   - Los tipos `Input`/`Output` salen de las tablas del doc; `Mapped` solo si el mapper cambia la forma.
   - Un mapper con comportamiento no trivial lleva su test.
7. Actualiza `<resource>/<version>/<resource>.keys.ts` (crea si falta) y el `index.ts` del recurso (solo queries y tipos, nunca services).
8. Corre `node "${CLAUDE_SKILL_DIR}/../deck-front-endpoint-index/scripts/index-endpoints.mjs"` si `deck-front-endpoint-index` está instalada y confirma que el endpoint ya no está en `pending`.
9. Corre lint y type-check del proyecto sobre lo creado.
10. Responde con la lista de archivos creados.

## No hace

- No toca vistas ni stores. No documenta el endpoint (`/deck-front-endpoint-doc`). No edita carpetas de core existentes salvo `keys.ts` e `index.ts`.
