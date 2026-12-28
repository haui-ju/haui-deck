> **Histórico, no vigente.** Describe ideas y un flujo anteriores (incluida la skill `project-init`, que no existe). El plan vigente es [`docs/ROADMAP.md`](../ROADMAP.md); lo aprovechable de aquí entra por ahí (F6.3).

## 1. Conocimiento de proyecto (código + docs / multimodal)

### 1.1 Graphify (oficial: PyPI `graphifyy`, CLI `graphify`)

**Fuentes:** [Graphify-Labs/graphify](https://github.com/Graphify-Labs/graphify), PyPI `graphifyy`, docs del proyecto.

#### Qué es
Herramienta que construye un **grafo de conocimiento** del proyecto y lo guarda en archivos bajo `graphify-out/` (típicamente `graph.json`, `graph.html`, `GRAPH_REPORT.md`). Se usa desde la terminal (`graphify …`) o como skill `/graphify` dentro de asistentes compatibles (Cursor, Claude Code, Codex, Gemini CLI, etc.), tras `graphify install`.

#### Qué hace (según su documentación)
- **Código:** parseo local con **tree-sitter** (AST). Esa parte es determinista y no necesita LLM; el código no sale de la máquina por ese pase.
- **Docs / PDF / imágenes / vídeo:** pueden entrar al mismo grafo; el pase semántico sobre media puede usar el modelo del asistente o una API configurada (no es “todo gratis y local” como el AST de código).
- Cada arista lleva etiqueta de confianza: **`EXTRACTED`** (explícito en el fuente) vs **`INFERRED`** (resuelto/inferido). Eso importa: no trates un `INFERRED` como hecho del parser.
- No es un índice vectorial clásico: consultas al grafo (`query`, `path`, `explain`), no “embeddings only”.
- Clustering de comunidades (p. ej. Leiden), “god nodes”, enlaces cross-file (`calls` / `imports` / `inherits`, etc. según lenguajes soportados).

#### Comandos / flags útiles (CLI / skill documentados)

| Comando | Para qué sirve |
|---------|----------------|
| `uv tool install graphifyy` luego `graphify install` | Instalar CLI y registrar la skill en el asistente |
| `graphify .` o `/graphify .` | Construir el grafo del directorio actual |
| `graphify ./ruta --update` | Actualización incremental (archivos cambiados) |
| `graphify . --watch` | Reindexar al detectar cambios (modo vigilancia) |
| `graphify hook install` / `status` / `uninstall` | Hook de git para refrescar tras commits |
| `graphify . --cluster-only` | Reagrupar comunidades sin re-extraer todo |
| `graphify . --no-viz` | Sin HTML; report + JSON |
| `graphify . --wiki` | Wiki markdown a partir del grafo |
| `graphify export callflow-html` | HTML de call-flow (Mermaid); puede regenerarse con hook |
| `graphify query "…"` | Pregunta en lenguaje natural → subgrafo acotado |
| `graphify query "…" --graph ruta/graph.json` | Apuntar a un `graph.json` concreto |
| `graphify query "…" --dfs` / `--budget N` | Variantes de recorrido / presupuesto |
| `graphify path "A" "B"` | Camino más corto entre dos nodos |
| `graphify explain "Nodo"` | Resumen de un nodo y conexiones |
| `graphify affected "…"` | (docs CLI) recorrido de impacto / afectados — verificar en tu versión con `graphify --help` |
| `graphify tree` | Visualización tipo árbol (flags `--root`, etc.) |
| `graphify reflect` | (docs) agrega señales de uso → p. ej. `LESSONS.md` — verificar versión |

Hay plataforma comercial en early access (`app.graphify.com`) distinta del CLI open-source; no mezclar productos al evaluar.

#### Ejemplo sencillo
Tras `graphify .` sobre un backend:

```bash
graphify explain "APIRouter"
graphify path "FastAPI" "ModelField"
graphify query "what connects auth to the database?"
```

Obtienes nodos, hops y tags `EXTRACTED`/`INFERRED` sin abrir decenas de archivos a mano.

#### Ventajas
- Une **código y documentación/media** en un solo grafo (pocos rivales lo hacen igual de explícito).
- Artefactos compartibles (`graph.html` / `graph.json`).
- AST de código local y etiquetado de aristas.

#### Límites (honestos)
- La calidad de `query` depende del grafo y del matching; un token corto o un nombre ambiguo puede no dar el nodo que esperas (comportamiento de búsqueda, no “magia”).
- Inferencias y pases sobre docs/media no son el mismo tipo de evidencia que un `EXTRACTED` del AST.
- Benchmarks propios del proyecto (LOCOMO, LongMemEval, etc.) miden **sus** escenarios; no demuestran superioridad universal frente a CBM/CodeGraph en *solo* call-graph de código.
- En comparativas comunitarias de “inteligencia de código puro”, a veces otras herramientas rinden mejor en callers/impacto; Graphify destaca más cuando el corpus **no es solo `.ts`/`.py`**.

#### Dónde encaja mejor
- Proyectos con **mucho MD/PDF/apuntes** + código.
- Querer un **mapa visual** y un `graph.json` consultable.
- Academia / investigación / onboarding de producto con docs.

#### Consideraciones
- Coste principal: **construir/actualizar** el grafo (CPU/disco). Consultas posteriores leen `graph.json`.
- Mantener frescura: `--update`, `--watch` o hooks.
- Choque: si también usas un MCP de grafo de código, define *qué pregunta va a cuál* (docs → Graphify; callers finos → MCP de código).

#### Integración haui-deck (**ya implementada**)
El suit `graphify` del deck no reemplaza la librería: el **consumidor** instala `graphifyy`; el deck orquesta `graphify update` / query vía runner, escribe bloques en `memory` y copia `.haui-deck/run-graphify.mjs` + `paths.mjs`. Skills slash: `deck-graphify-init|refresh|status|open|remove|clear`.

#### Config (real hoy)

```json
"memory": {
  "enabled": true,
  "default": "root",
  "blocks": [
    {
      "id": "root",
      "provider": "graphify",
      "scope": ".",
      "artifacts": {
        "dir": "graphify-out",
        "graph": "graphify-out/graph.json",
        "html": "graphify-out/graph.html"
      }
    },
    {
      "id": "apuntes",
      "provider": "graphify",
      "scope": "docs/apuntes",
      "artifacts": {
        "dir": "docs/apuntes/graphify-out",
        "graph": "docs/apuntes/graphify-out/graph.json",
        "html": "docs/apuntes/graphify-out/graph.html"
      }
    }
  ]
}
```

`enabled: false` → pausa index/query del deck (noop); status/remove/clear siguen. Varios bloques = varios scopes.

---

### Tabla comparativa — §1 Multimodal / mapa de proyecto

| Criterio | Graphify (CLI/skill oficial) | Grafo “solo código” (§2) | DeepWiki (referencia) |
|----------|------------------------------|---------------------------|------------------------|
| Entrada típica | Código + docs/PDF/media | Código fuente | Repo GitHub **público** |
| AST local código | Sí (tree-sitter) | Sí (según tool) | Servicio cloud |
| Consulta | `query` / `path` / `explain` | Tools MCP/CLI propias | Chat sobre wiki generada |
| HTML del grafo | Sí (`graph.html`) | A veces | Wiki web |
| Uso privado | Sí (CLI local) | Sí | No pensado para privado |
| Mejor para | Mapa amplio + docs | Callers / impacto | Explorar OSS público |

---

## 2. Inteligencia sobre **código** (MCP / CLI)

Herramientas orientadas a que el agente pregunte al **índice estructural** en lugar de hacer bucles largos de grep/read. Solapan entre sí: elige **una** como primaria.

### 2.1 codebase-memory-mcp (CBM)

**Fuente:** [DeusData/codebase-memory-mcp](https://github.com/DeusData/codebase-memory-mcp).

#### Qué es
Servidor MCP (y CLI) que indexa repositorios en un **grafo persistente de código**. Distribuye binario nativo; el `install` configura clientes detectados. Claims propios: indexación muy rápida, queries sub-ms, fuerte reducción de tokens vs exploración archivo a archivo — **medir en tu repo**.

#### Qué hace
- Parseo tree-sitter (muchos lenguajes) y, en un subconjunto, resolución de tipos tipo “Hybrid LSP” (documentado para varios lenguajes mainstream).
- Búsqueda estructural, traza de llamadas, impacto de cambios git, overview de arquitectura, Cypher-like de solo lectura, ADR, búsqueda semántica con embeddings **embebidos en el binario** (sin API key de embeddings, según su README).
- Watcher / auto-index configurables.

#### Tools MCP / CLI documentados (lista oficial resumida)

| Tool | Rol |
|------|-----|
| `index_repository` | Indexar un repo |
| `list_projects` / `delete_project` / `index_status` | Gestión de proyectos indexados |
| `search_graph` | Búsqueda estructurada (nombre, label, archivo, degree…) |
| `trace_path` (`trace_call_path`) | Quién llama / qué llama (BFS, profundidad limitada) |
| `detect_changes` | Diff git → símbolos afectados + riesgo |
| `query_graph` | Consultas estilo openCypher (read-only, subset) |
| `get_graph_schema` | Esquema del grafo |
| `get_code_snippet` | Fuente de una función por nombre calificado |
| `get_architecture` | Overview (lenguajes, paquetes, rutas, hotspots…) |
| `search_code` | Grep-like sobre archivos indexados |
| `manage_adr` | CRUD de Architecture Decision Records |
| `semantic_query` | Búsqueda vectorial local (embeddings embebidos) |
| `ingest_traces` | Trazas runtime para validar edges HTTP (avanzado) |

CLI: `codebase-memory-mcp cli <tool> …` (p. ej. `cli index_repository`, `cli search_graph`).

#### Ejemplo sencillo
Indexas el monorepo → `trace_path` sobre un servicio de pagos → ves callers/callees sin abrir 30 archivos. Antes de un PR: `detect_changes` sobre el diff.

#### Ventajas
- Superficie MCP amplia y explícita para agentes.
- Local; sin depender de un SaaS de embeddings (según diseño actual).
- Pensado para repos grandes.

#### Límites
- No sustituye un grafo multimodal de **PDF/docs** (Graphify).
- La resolución semántica/LSP híbrida no es perfecta en todos los lenguajes/frameworks.
- Muchos tools: el agente puede elegir mal si no se guía (menos tools listados a veces ayuda; ahí CodeGraph toma otro enfoque).

#### Dónde encaja
Monorepos y bases grandes donde “quién usa X” es la pregunta habitual.

#### Consideraciones
Indexación: de segundos a minutos según tamaño (ellos citan el kernel ~3 min — claim). Queries: baratas tras indexar. Choque fuerte con CodeGraph/CRG si los tres están activos.

#### Integración haui-deck (**propuesta**)
1. El consumidor instala el binario MCP (`codebase-memory-mcp install`) — igual que Graphify CLI, fuera del paquete npm del deck.
2. Suit nuevo p.ej. `suit/cbm/` con scripts que lean `tools.codeIntelligence` y llamen `cli index_repository` / documenten qué MCP tools usar.
3. AGENTS/router: callers/impacto → CBM; docs/PDF → `memory` Graphify.
4. **No** meter CBM dentro de `memory.blocks` como si fuera Graphify: otro proveedor, otra forma de artefacto.

#### Config propuesta

```json
"tools": {
  "codeIntelligence": {
    "enabled": true,
    "provider": "cbm",
    "mcp": "codebase-memory-mcp",
    "autoIndex": true,
    "projectKey": null
  }
}
```

`provider` es **pick-one**: `cbm` | `codegraph` | `crg`. No activar dos a la vez.

---

### 2.2 CodeGraph (`@colbymchenry/codegraph`)

**Fuentes:** docs MCP de CodeGraph, npm `@colbymchenry/codegraph`, repo colbymchenry/codegraph.

#### Qué es
Índice local de código (carpeta `.codegraph/`) + MCP/CLI. Enfoque actual: **una herramienta MCP principal** por defecto.

#### Qué hace
- Por defecto el MCP expone **`codegraph_explore`**: una pregunta o lista de símbolos/archivos → fuente con números de línea (forma similar a un Read), caminos de llamada (incluye hops de dispatch dinámico que grep no ve) y resumen de blast-radius.
- Otras tools existen (`node`, `search`, `callers`, `callees`, `impact`, `files`, `status`) pero **no se listan por defecto**; se reactivan con `CODEGRAPH_MCP_TOOLS=explore,node,search,…` o vía CLI (`codegraph explore`, `codegraph callers`, …).
- Hay file watching / sync en el producto (índice que se mantiene al desarrollar). Revisar telemetría (a menudo opt-out, no opt-in) en la versión que instales.

#### Comandos útiles

| Interfaz | Uso |
|----------|-----|
| `codegraph init` (u opciones de init documentadas) | Crear índice del proyecto |
| MCP `codegraph_explore` | Herramienta primaria del agente |
| `codegraph explore "…"` | Equivalente CLI |
| `codegraph callers` / `callees` / `impact` / `query` / `status` / `files` | CLI de precisión |
| `projectPath` en el tool | Consultar otro árbol indexado (monorepo / segundo repo) |

#### Ejemplo sencillo
“¿Cómo llega el login a la sesión?” → una llamada `codegraph_explore` con los nombres del flujo → código + call path, en lugar de 20 greps.

#### Ventajas
- UX de agente simple (un tool fuerte reduce malas elecciones).
- Bueno para “cómo funciona / flujo / qué toca” mientras editas.
- Sync continuo útil en sesiones largas.

#### Límites
- No es multimodal docs/PDF.
- Sin deduplicación configurada, devolver fuente en cada call puede **aumentar** tokens en chats largos (hay flags/env de dedup en algunas versiones — verificar).
- Telemetría: revisar antes de entornos estrictos.

#### Dónde encaja
Coding diario en repos medianos/grandes; equipos que prefieren un MCP “de un botón”.

#### Integración haui-deck (**propuesta**)
Misma ranura `tools.codeIntelligence` que CBM. El deck solo cambia `provider` y el nombre MCP; el índice vive en `.codegraph/` del repo (artefacto de CodeGraph, no de Graphify).

#### Config propuesta

```json
"tools": {
  "codeIntelligence": {
    "enabled": true,
    "provider": "codegraph",
    "mcp": "codegraph",
    "indexDir": ".codegraph",
    "mcpToolsEnv": null
  }
}
```

`mcpToolsEnv` opcional: documentar si el proyecto quiere `CODEGRAPH_MCP_TOOLS=explore,callers,…`.

---

### 2.3 code-review-graph (CRG)

**Fuente:** [tirth8205/code-review-graph](https://github.com/tirth8205/code-review-graph).

#### Qué es
MCP + CLI Python que construye un grafo local (p. ej. bajo `.code-review-graph/`) orientado a **review, impacto y flujos**, con muchas tools (el README habla del orden de ~30; se pueden filtrar con `--tools` / env).

#### Qué hace
Indexa código; ofrece contexto mínimo para empezar una tarea, radio de impacto, contexto de review, queries de callers/callees/tests/imports, flujos de ejecución, comunidades, overview de arquitectura, detección de cambios con riesgo, búsqueda semántica (embeddings opcionales / locales según config), prompts MCP de workflow (`review_changes`, `pre_merge_check`, etc.).

#### Tools que más suelen mirarse

| Tool | Rol |
|------|-----|
| `build_or_update_graph_tool` | Construir / actualizar grafo |
| `get_minimal_context_tool` | Contexto muy compacto (entrada) |
| `get_impact_radius_tool` | Blast radius de archivos tocados |
| `get_review_context_tool` | Contexto pensado para review |
| `detect_changes_tool` | Impacto de cambios con score de riesgo |
| `query_graph_tool` | Callers, callees, tests, imports… |
| `semantic_search_nodes_tool` | Búsqueda por nombre/significado |
| `list_flows_tool` / `get_flow_tool` / `get_affected_flows_tool` | Flujos de ejecución |
| `get_architecture_overview_tool` | Overview por comunidades |

Claims de reducción de tokens: del proyecto/benchmarks propios — validar.

#### Ejemplo sencillo
Antes de merge: `detect_changes_tool` + `get_review_context_tool` sobre el diff → el agente revisa con mapa estructural, no leyendo el repo entero.

#### Ventajas
- Muy alineado a **code review** e impacto.
- Mucho control (filtrar tools en clientes con poco presupuesto de tools).

#### Límites
- Superficie grande → hay que acotar tools o el agente se pierde.
- Calidad sensible a postproceso / embeddings según cómo lo configures.
- Solapa CBM y CodeGraph.

#### Dónde encaja
Equipos con mucho PR/MR y preguntas de “qué rompe este cambio”.

#### Integración haui-deck (**propuesta**)
Misma ranura `codeIntelligence` con `provider: "crg"`. Índice típico `.code-review-graph/`. Útil enlazar con skills de PR del deck (cuando existan) para “review context” antes de `gh`/`glab`.

#### Config propuesta

```json
"tools": {
  "codeIntelligence": {
    "enabled": true,
    "provider": "crg",
    "mcp": "code-review-graph",
    "indexDir": ".code-review-graph",
    "defaultTools": [
      "get_minimal_context_tool",
      "detect_changes_tool",
      "get_review_context_tool",
      "query_graph_tool"
    ]
  }
}
```

`defaultTools` = lista que el deck documenta/recomienda filtrar en el MCP (CRG permite `--tools`); no inventa tools nuevas.

---

### 2.4 GitNexus

**Fuente:** documentación/comparativas (p. ej. reseñas de code-intelligence); verificar repo y licencia actuales.

#### Qué es
Grafo de repositorio con consultas de impacto, análisis incremental / watch, integración profunda en algunos agentes. Licencia frecuentemente citada como **PolyForm Noncommercial** (uso comercial restringido salvo términos).

#### Qué hace
Mapa estructural + impacto; opciones remotas en algunas configuraciones (revisar data-flow).

#### Consideración crítica
**No asumir uso libre en empresa** sin leer la licencia. Por eso no es candidato “default” sin pasar por legal.

#### Dónde encaja
Proyectos personales / no comerciales, o tras acuerdo de licencia.

#### Integración haui-deck (**propuesta, condicional**)
Solo si legal OK: `provider: "gitnexus"` en `codeIntelligence`. Hasta entonces, **no** exponerlo en el default del deck.

```json
"tools": {
  "codeIntelligence": {
    "enabled": false,
    "provider": "gitnexus",
    "mcp": "gitnexus",
    "licenseReviewed": false
  }
}
```

---

### 2.5 Serena

**Fuente:** [oraios/serena](https://github.com/oraios/serena), docs oraios.github.io/serena.

#### Qué es
MCP que da al agente capacidades **tipo IDE a nivel de símbolo**: encontrar símbolos, referencias, outlines, diagnósticos; editar/reemplazar cuerpos de símbolo; rename (LSP); con plugin JetBrains (de pago) move/inline/debug más ricos. Backend por defecto: language servers (LSP); alternativa JetBrains.

#### Qué hace (y qué no)
- **Sí:** navegación y edición semántica (“rename esta clase en todo el proyecto con el LS”).
- **No:** no es un sustituto de Graphify para PDF/docs, ni el mismo producto que un grafo precomputado de todo el repo (aunque tiene un sistema de **memory** configurable para workflows largos).

Licencia: aplicación **GPL-3.0-or-later**; SolidLSP en MIT. El conjunto distribuido queda bajo GPL.

#### Capacidades documentadas (resumen)

| Área | Ejemplos |
|------|----------|
| Retrieval | find symbol, overview de archivo, find references, declaration/implementations (límites según LS), diagnostics |
| Refactor | rename (símbolos vía LS); move/inline más completos con JetBrains |
| Edición simbólica | replace symbol body, insert before/after, safe delete |
| Debug | vía plugin JetBrains |
| Memory | sistema de memoria para agentes (desactivable) |

Instalación documentada: `uv tool install … serena-agent`, `serena init` (no marketplaces MCP desactualizados).

#### Ejemplo sencillo
El agente ya sabe *qué* archivo tocar; con Serena hace rename/references de un símbolo sin sed frágil.

#### Ventajas
- Precisión de IDE donde el language server es bueno.
- Complemento natural **después** de saber la zona (grafo u otra búsqueda).

#### Límites
- Arrancar LS puede ser lento/pesado.
- Calidad = calidad del language server del lenguaje.
- GPL: implica cuidados al redistribuir/empaquetar.

#### Dónde encaja
Refactors y navegación fina en lenguajes con buen LSP; monorepos donde grep miente.

#### Integración haui-deck (**propuesta**)
Capa aparte de `codeIntelligence` (no pick-one del grafo): MCP Serena en el consumidor + flag en config. El deck no redistribuye el binario GPL; solo referencia `enabled` y backend.

#### Config propuesta

```json
"tools": {
  "symbolIde": {
    "enabled": true,
    "provider": "serena",
    "mcp": "serena",
    "backend": "lsp"
  }
}
```

`backend`: `lsp` | `jetbrains` (según docs Serena).

---

### 2.6 grepai (y búsqueda semántica local)

**Fuente:** reseñas/docs del proyecto grepai (verificar README actual al instalar).

#### Qué es
Búsqueda semántica sobre código (embeddings), a menudo con opción local (p. ej. Ollama) u hosted. Algunos builds añaden trace de llamadas.

#### Qué hace
Responde “código que hace X” cuando no conoces el nombre exacto del símbolo. No reemplaza un grafo de dependencias completo.

#### Consideraciones
Si los embeddings son hosted, **el código (o chunks) salen de la máquina**. Configura local si hay IP sensible.

#### Dónde encaja
Repos grandes con nombres inconsistentes; preguntas vagas de dominio.

#### Integración haui-deck (**propuesta**)

```json
"tools": {
  "semanticSearch": {
    "enabled": true,
    "provider": "grepai",
    "mcp": "grepai",
    "embeddings": "local"
  }
}
```

`embeddings`: `local` | `hosted` (si hosted, documentar riesgo de egress). Nota: CBM ya trae `semantic_query`; no hace falta grepai + CBM semantic a la vez sin motivo.

---

### 2.7 ContextAtlas

**Fuente:** descripciones MCP/Glama del proyecto ContextAtlas.

#### Qué es
Infraestructura de contexto más amplia: retrieval híbrido (tree-sitter chunks + FTS + vectores), expansión, packing con presupuesto de tokens, memorias de proyecto / largo plazo, observabilidad. Se presenta como CLI, MCP o librería.

#### Qué hace
Cubre a la vez “buscar código”, “empaquetar contexto” y “guardar memoria”. Es más **plataforma** que un solo grafo.

#### Límites
Más componentes que operar (Node, stores, embeddings). Solapa Graphify + CBM + AIC a la vez; suele ser *o* un stack modular *o* Atlas, no los cuatro el primer día.

#### Integración haui-deck (**propuesta**)
Tratarlo como **perfil alternativo**, no como suma a CBM+AIC+Graphify:

```json
"tools": {
  "contextPlatform": {
    "enabled": true,
    "provider": "contextatlas",
    "mcp": "contextatlas",
    "mode": "retrieval-only"
  },
  "codeIntelligence": { "enabled": false },
  "contextPack": { "enabled": false }
}
```

Si `contextPlatform.enabled`, el router del deck debería desactivar o ignorar las capas solapadas.

---

### 2.8 Aider repo-map (referencia)

Mapa de definiciones/referencias **dentro de Aider** para llenar su ventana de contexto. No es un MCP genérico instalable “para Cursor” como los anteriores; sirve como referencia de diseño (“ranking de símbolos para un budget”), no como dependencia obligatoria si no usas Aider.

---

### Tabla comparativa — §2 Código

| Criterio | CBM | CodeGraph | CRG | GitNexus | Serena | grepai | ContextAtlas | Graphify |
|----------|-----|-----------|-----|----------|--------|--------|--------------|----------|
| Tipo | Grafo código + MCP rico | Índice + `explore` | Grafo review/impacto | Grafo repo | IDE/LSP MCP | Semántica | Plataforma contexto | Grafo multimodal |
| Tool UX agente | Muchas tools | 1 tool default | Muchas (filtrables) | Según producto | Tools IDE | Search | Muchas | CLI/skill query/path/explain |
| Docs/PDF | No (foco código) | No | Limitado / docs sections | No | No | No | Parcial | **Sí** |
| Rename semántico | No (navegación/grafo) | No | Preview/apply refactor (CRG) | — | **Sí (LSP)** | No | — | No |
| Licencia a chequear | MIT (verificar release) | MIT + telemetría | Verificar repo | **Noncommercial** frecuente | **GPL app** | Verificar + embeds | Verificar | Apache-2.0 |
| Repo gigante | Fuerte (claim) | Fuerte | Fuerte en review | Fuerte* | Complemento | Útil | Útil | Útil si hay docs |
| Pick-one día 1 | Candidato fuerte | Candidato fuerte | Si el dolor es PR | Solo si licencia OK | Fase posterior | Fase posterior | Evaluar aparte | Ya si quieres multimodal |

\*Solo si la licencia lo permite.

---

## 3. Empaquetar contexto (archivos → prompt)

No construyen un grafo de callers; **eligen o comprimen archivos** para caber en el contexto del modelo.

### 3.1 AIC (agent-input-compiler / `@jatbas/aic`)

**Fuente:** [Jatbas/agent-input-compiler](https://github.com/Jatbas/agent-input-compiler).

#### Qué es
MCP local que, frente a una tarea, clasifica intención, selecciona archivos relevantes, aplica filtros (incl. secretos) y comprime hacia un **presupuesto de tokens**.

#### Qué hace
Reduce contexto irrelevante antes de que el modelo razone. Complementa (no sustituye) un grafo: el grafo localiza; AIC acota el pack.

#### Tools
Los nombres exactos (`aic_compile`, etc.) están en su README/MCP — verificar al instalar; el flujo documentado es “compilar un paquete acotado por tarea”.

#### Ventajas / límites
- +: ahorra tokens en monorepos.
- −: si el clasificador se equivoca, faltan archivos (hay que pedir ampliación).

#### Integración haui-deck (**propuesta**)
MCP AIC en Cursor (global o workspace). El deck lee `tools.contextPack` y, en skills de flujo, indica “compilar pack antes de editar”. No sustituye `memory` Graphify.

#### Config propuesta

```json
"tools": {
  "contextPack": {
    "enabled": true,
    "provider": "aic",
    "mcp": "aic"
  }
}
```

---

### 3.2 Repomix

**Fuente:** proyecto Repomix (MIT).

#### Qué es
CLI/MCP para **exportar** un repo (o globs) a un artefacto estructurado con control de tokens. Opcional watch para regenerar.

#### Qué hace
Pack reproducible (“estos paths, este budget”). Útil para handoff, otro modelo, o CI. No responde “quién llama a X”.

#### Nota
Opciones tipo `--sandbox` limitan paths a nivel de la app; **no** son un sandbox de sistema operativo.

#### Integración haui-deck (**propuesta**)
Misma ranura `contextPack` con otro provider (pick-one con AIC):

```json
"tools": {
  "contextPack": {
    "enabled": true,
    "provider": "repomix",
    "include": ["suit/**", "src/**"],
    "out": ".haui-deck/packs/latest.xml"
  }
}
```

---

### 3.3 code2prompt

CLI/TUI (Rust) + bindings/MCP: armar contexto con **plantillas**. Misma familia que Repomix (packaging), otro UX.

#### Integración haui-deck (**propuesta**)
`contextPack.provider: "code2prompt"` — misma ranura pick-one.

---

### 3.4 Repo Prompt

Producto orientado a context packs / codemaps / workflows de plan-build-review vía MCP. Puede implicar producto de pago o app. Evaluar coste y lock-in frente a AIC/Repomix open-source.

#### Integración haui-deck (**propuesta**)
Solo si el equipo ya paga/usa Repo Prompt:

```json
"tools": {
  "contextPack": {
    "enabled": true,
    "provider": "repoprompt",
    "mcp": "repo-prompt"
  }
}
```

---

### Tabla comparativa — §3 Packing

| Criterio | AIC | Repomix | code2prompt | Repo Prompt |
|----------|-----|---------|-------------|-------------|
| Entrada | Tarea / mensaje | Paths / repo | Templates | UI/MCP producto |
| Salida | Pack acotado | Artefacto export | Prompt armado | Pack + workflows |
| Grafo callers | No | No | No | No |
| Mejor para | Coding agent en vivo | Export / handoff | Scripts | Equipos en ese producto |

---

## 4. Memoria entre sesiones (decisiones / estado)

Distinto de “grafo del código”: guarda **lo que el agente o el humano acordaron**, para no re-explicarlo mañana.

### 4.1 Notas en el repo (enfoque mínimo)

Un markdown versionado (`decisions.md`, ADR en git). Sin MCP. Búsqueda = grep o el propio agente. Suficiente para pocos acuerdos.

#### Integración haui-deck (**propuesta**)
Path bajo `.haui-deck/` para no mezclar con docs de producto:

```json
"tools": {
  "sessionMemory": {
    "enabled": true,
    "provider": "notes",
    "path": ".haui-deck/notes.md"
  }
}
```

Skills futuras del deck solo append/search ese archivo.

---

### 4.2 Context Fabric

MCP local-first (SQLite, embeddings locales según docs): memorias por capas (sesión / proyecto / cross-project), índice de código, recall, import de docs, backup. Muchas tools MCP. Útil si quieres memoria **estructurada** sin cloud; más ops que un markdown.

#### Integración haui-deck (**propuesta**)

```json
"tools": {
  "sessionMemory": {
    "enabled": true,
    "provider": "context-fabric",
    "mcp": "context-fabric"
  }
}
```

Pick-one con `notes` / `engram`: un solo `sessionMemory.provider`.

---

### 4.3 Engram-MCP

MCP: búsqueda de código híbrida, `remember` / `recall`, mapa de arquitectura, detección de convenciones, contexto de git history. Tools documentados incluyen `search_code`, `remember`, `recall`, `get_architecture`, `get_history`, `get_conventions`, status. Solapa §2 y §4: no hace falta junto a CBM + Fabric el mismo mes sin probar.

#### Integración haui-deck (**propuesta**)

```json
"tools": {
  "sessionMemory": {
    "enabled": true,
    "provider": "engram",
    "mcp": "engram"
  }
}
```

---

### 4.4 Agent Knowledge / TINM

Memoria cross-session / protocolos para varios clientes. Útiles si saltas entre Cursor, Claude Code, web, etc. Verificar madurez y privacidad de cada uno.

#### Integración haui-deck (**propuesta**)
Opcional; no es el default. Si se usa, `sessionMemory.provider` apunta al MCP concreto tras verificar docs.

---

### Tabla comparativa — §4 Sesión

| Criterio | Markdown en git | Context Fabric | Engram | Agent Knowledge / TINM |
|----------|-----------------|----------------|--------|-------------------------|
| Setup | Mínimo | Medio | Medio | Variable |
| Código estructural | No | Parcial | Parcial | No |
| Decisiones / ADR | Sí (manual) | Sí | Sí (`remember`) | Sí |
| Cloud | No | Local-first (docs) | Local (claims) | Según tool |
| Empezar por | **Sí** | Si el MD se queda corto | Si quieres código+memoria juntos | Multi-cliente |

---

## 5. Forges, tareas y avisos

### 5.1 GitHub

CLI oficial `gh` (PR, checks, issues, comentarios) y/o MCP/extensiones del ecosistema. Sirve para **operar el forge**, no para indexar el código.

Comandos típicos a conocer: `gh pr create`, `gh pr view`, `gh pr checks`, `gh issue list`. Auth: `gh auth`.

#### Integración haui-deck (**propuesta**)

```json
"tools": {
  "forge": {
    "enabled": true,
    "github": { "enabled": true, "cli": "gh" },
    "gitlab": { "enabled": false }
  }
}
```

El router de PR detecta `git remote`; si es github.com usa `gh`.

---

### 5.2 GitLab

CLI `glab` y **MCP server oficial de GitLab** (OAuth; acceso a proyectos, issues, MR, y en versiones recientes más tools de CI/automation con governance). Self-managed: URL del instance.

#### Integración haui-deck (**propuesta**)

```json
"tools": {
  "forge": {
    "enabled": true,
    "github": { "enabled": true, "cli": "gh" },
    "gitlab": {
      "enabled": true,
      "cli": "glab",
      "mcp": true,
      "host": null
    }
  }
}
```

`host: null` = gitlab.com; string = self-managed URL.

---

### 5.3 ClickUp

**MCP oficial** (`https://mcp.clickup.com/mcp`, OAuth). Lee/actúa sobre tasks, docs, comentarios, etc., según permisos y rate limits del plan. No indexa tu codebase. Existe además integración nativa ClickUp↔GitLab/GitHub (IDs en branch/MR); el MCP es otra puerta (asistente → ClickUp).

#### Integración haui-deck (**propuesta**)

```json
"tools": {
  "clickup": {
    "enabled": true,
    "mcp": "clickup",
    "syncWithForge": true
  }
}
```

`syncWithForge: true` = al abrir PR/MR, el agente puede actualizar la tarea (comportamiento de skill; OAuth lo maneja el MCP de ClickUp).

---

### 5.4 Microsoft Teams

Incoming webhooks o bots: **notificar** humanos (“MR listo”, “pipeline rojo”). No es memoria ni grafo. El secreto del webhook no va a git.

#### Integración haui-deck (**propuesta**)

```json
"tools": {
  "notify": {
    "enabled": true,
    "provider": "teams",
    "webhookEnv": "TEAMS_WEBHOOK_URL"
  }
}
```

Solo el **nombre** de la variable de entorno en config; el secreto vive en el entorno local/CI.
