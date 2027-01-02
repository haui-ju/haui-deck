---
name: deck-front-domain-doc
description: >-
  Inspects a view or a core resource and creates or updates its DOMAIN.md: the
  business, the API→store→UI data flow, surfaces, decisions taken and where to
  touch, so Claude can read it before changing that area. Use when the user runs
  /deck-front-domain-doc, asks to document how a view or core resource works, or
  asks to audit a stale DOMAIN.md.
disable-model-invocation: true
argument-hint: "<ruta de la vista o recurso> [audit] [--app <nombre>]"
allowed-tools: Read, Glob, Grep, Write, Edit, Bash(git log *), Bash(node *endpoint-find.mjs*), Bash(node *ensure-haui-deck.mjs*)
---

# Deck domain doc

Genera o actualiza `DOMAIN.md` en la raíz de una **vista** (`views/<feature>/`) o de un **recurso de core** (`core/<recurso>/<versión>/`). Un hook obliga a leerlo antes de editar esa carpeta, así que debe bastar para entender y actuar sin recorrer todos los archivos. Nombre en inglés; contenido en español.

## Instructions

1. **Alcance:** `$ARGUMENTS` = carpeta objetivo. Si hay varias candidatas con el mismo nombre, pregunta. Tipo: vista (tiene `index.tsx` de pantalla) o recurso de core.
   - **Turborepo** (`workspace` en `.haui-deck/config.yaml`): una vista es de una app (`<workspace.apps.<app>>/src/views/<feature>/`); la app es `--app <nombre>`, la carpeta donde estás o la que deduzcas de la ruta dada (si hay dos apps con esa vista, pregunta). Un recurso de core vive en el paquete compartido (`packages.core/src/<servicio>/…`) y lo usan varias apps: su `DOMAIN.md` nombra las apps y vistas que lo consumen (`endpoint-find` → `usedBy`). El `DOMAIN.md` va dentro de la carpeta objetivo, nunca en la raíz del monorepo.
   - Si falta una ruta del config (`packages.core`), pregunta al usuario si la sugerida es correcta y guárdala con `node "${CLAUDE_SKILL_DIR}/../deck-core-init/scripts/ensure-haui-deck.mjs" set <sección>.<clave> <ruta>`.
2. **Lee el `DOMAIN.md` existente completo.** Se fusiona: se corrige lo que el código contradice y se conservan las secciones manuales aún ciertas. Nada se borra sin evidencia.
3. **Inspecciona el código real** (nunca inventes): `node "${CLAUDE_SKILL_DIR}/../deck-front-endpoint/scripts/endpoint-find.mjs" <nombre>` para endpoints/hooks/docs (solo si `deck-front-endpoint` está instalada; si no, lee los `queries.yml` de la carpeta del core y busca con Grep); stores, hooks de orquestación, mappers, diálogos, tablas, filtros. Las reglas de negocio se transcriben leyendo la función, con su path.
4. **Decisiones:** fuentes en este orden: changes/specs del repo, `git log --oneline -- <carpeta>` (solo lectura), `docs/`, lo que el usuario explicó (fuente «usuario, AAAA-MM-DD»). Cada decisión: qué, por qué, alternativa descartada, fuente. Lo raro sin fuente va a «Preguntas abiertas».
5. Escribe con la plantilla de [references/template.md](references/template.md). Termina con `Última revisión: deck-front-domain-doc (AAAA-MM-DD)`.
6. Modo `audit` (segundo argumento): no edita; lista gaps con prioridad.
7. Cierre: tabla con archivo (creado/actualizado/sin cambios), core referenciado, decisiones registradas.

## Reglas

- Solo cuando el usuario lo pide. Si ves un DOMAIN desactualizado mientras trabajas en otra cosa, avísalo en una línea; no lo reescribas.
- No implementa features ni toca código. No regenera índices.
