> **Histórico, no vigente.** Describe ideas y un flujo anteriores (incluida la skill `project-init`, que no existe). El plan vigente es [`docs/ROADMAP.md`](../ROADMAP.md); lo aprovechable de aquí entra por ahí (F6.3).

## Paso 1 — Spec / plan (y pulir el requerimiento)

**El problema humano:** te llega un ticket en lenguaje natural (“que el cupón no se pierda al refrescar”). Si se lo tiras crudo al agente, a veces inventa alcance, a veces se queda corto. Quieres un momento de **acuerdo** antes del código.

### OpenSpec (recomendado)

**En una frase:** es una carpeta en tu repo donde queda escrito *qué vamos a cambiar*, *por qué*, *cómo* y *la lista de tareas* — y el agente sigue eso en lugar de improvisar desde el chat.

**Analogía:** como una mini-RFC por feature. No documentas todo el sistema otra vez; solo el **delta** (“añadimos X, modificamos Y”). Por eso encaja bien en código que ya existe (brownfield), que es tu caso típico en empresa.

**Fuentes:** [Fission-AI/OpenSpec](https://github.com/Fission-AI/OpenSpec).

**Cómo se instala (una vez por máquina / repo):**

```bash
npm install -g @fission-ai/openspec@latest
cd tu-repo && openspec init
```

Eso deja slash-commands en Cursor (a veces se escriben `/opsx-explore` en vez de `/opsx:explore` — `openspec init` te dice la forma exacta).

**Cómo se siente un martes:**

1. Pegas el ticket (o el enlace ClickUp + el texto).  
2. Lanzas **explore** — el agente *pregunta y piensa*, no codea. Aquí se “pule” el requerimiento.  
3. Si el alcance te convence, **propose** — aparecen archivos en `openspec/changes/…`.  
4. Los lees tú (5–15 min). Corriges lo raro.  
5. **apply** — implementa el checklist.  
6. Cuando mergeas mentalmente la feature, **archive** — el cambio queda archivado y las specs “oficiales” se actualizan.

| Comando (Cursor suele usar guión) | Qué hace en humano |
|-----------------------------------|--------------------|
| `/opsx-explore` | “Hablemos del problema; no toques código” |
| `/opsx-propose nombre-corto` | “Escribe la propuesta y las tareas en disco” |
| `/opsx-apply` | “Haz las tareas de la lista” |
| `/opsx-update` | “El plan cambió a mitad; alinea los markdowns” |
| `/opsx-archive` | “Cerramos este change; actualiza la verdad del repo” |

**Ejemplo:**

```text
Tú: /opsx-explore El checkout debe recordar el cupón si el usuario refresca la página
Agente: ¿Solo cupones de marketing o también gift cards? ¿mobile también? …
Tú: solo marketing, web y mobile
Tú: /opsx-propose persist-checkout-coupon
…revisas proposal.md y los escenarios…
Tú: /opsx-apply
…código…
Tú: /opsx-archive
```

**Qué te da que puedes reutilizar en skills propias:** la idea de artefactos fijos (`proposal` / `tasks` / escenarios Given-When-Then). Aunque un día dejes OpenSpec, una skill tuya puede exigir el mismo shape de markdown.

**Ventajas:** poco roce; queda rastro en git; explore evita el SaaS de “prompt polish”; funciona con muchos agentes.  
**Desventajas:** el equipo tiene que *leer* los artefactos (si nadie revisa, es teatro); si código y specs divergen, hay que reconciliar a mano.  
**¿Deberías usarlo?** **Sí, como camino principal** para features normales.  
**¿Solo una parte?** Sí: puedes usar solo `explore` + `propose` y aplicar a mano al principio, hasta confiar en `apply`.

---

### Alternativa: GitHub Spec Kit

**En una frase:** el “harness” de GitHub para desarrollo dirigido por specs: primero una **constitución** del proyecto (cómo codeamos aquí), luego specify → plan → tasks → implement.

**Fuente:** [github/spec-kit](https://github.com/github/spec-kit).

**Cómo se siente:** más “proceso de producto” que OpenSpec. Sirve muy bien cuando arrancas algo nuevo o quieres que *todas* las features hereden las mismas reglas (testing, estilo, seguridad).

**Comandos típicos (tras `specify init`):** `/speckit.constitution`, `/speckit.specify`, `/speckit.plan`, `/speckit.tasks`, `/speckit.implement` (en algunos clientes son skills `speckit-*`).

**¿Deberías usarlo?** Solo si el dolor es “el equipo no tiene reglas comunes” o es **greenfield**. En un monorepo viejo con tickets diarios, OpenSpec suele rozar menos.  
**¿Reutilizar solo una parte?** La idea de **constitution** (un `AGENTS.md` / reglas de oro del repo) sí la puedes copiar aunque te quedes con OpenSpec — no hace falta instalar Spec Kit entero.  
**No combines** Spec Kit + OpenSpec como dos fuentes de verdad.

---

### Alternativa: BMAD Method

**En una frase:** una metodología grande con “personas” (analista, arquitecto, etc.) y puertas de calidad. Pensada para epics serios, no para el ticket de media tarde.

**Fuente:** [bmad-code-org/BMAD-METHOD](https://github.com/bmad-code-org/BMAD-METHOD).

**Cómo se siente:** más ceremonia, más artefactos, más trazabilidad. Útil si mañana alguien audita “¿por qué se decidió esto?”.

**¿Deberías usarlo?** **No para tu flujo diario** de rama → PR → ClickUp. Sí si un proyecto es grande, regulado o el equipo quiere simular un squad de agentes.  
**¿Solo una parte?** Puedes inspirarte en “brief + story + acceptance” sin montar BMAD completo.  
**Choque:** es otro framework SDD; no lo pongas al lado de OpenSpec.

---

### Alternativa: Superpowers

**En una frase:** no es un formato de specs en carpeta; es un **paquete de skills** que obliga al agente a comportarse como ingeniero disciplinado: brainstorm, plan en trozos, TDD, review.

**Cómo se siente:** el agente se resiste a “codear de una” y te pide firmar diseños. Muy popular en el mundo Claude Code; también hay soporte en otros harnesses.

**¿Deberías usarlo como reemplazo de OpenSpec?** Solo si odias carpetas `openspec/` y prefieres disciplina *en el chat*.  
**¿Mejor solo una parte?** **Sí — y es el combo que más recomienda la comunidad:** OpenSpec para el *qué*, Superpowers (o hábitos TDD/review) solo en la *ejecución*.  
**Qué reutilizar en skills propias:** “no implementar hasta que haya escenarios”, “tests antes”, “pase de review antes de PR” — eso puede vivir en tus skills `gh-pr-ship` / AGENTS sin instalar Superpowers.

---

### Alternativa: GSD Core

**En una frase:** framework centrado en **no perder el hilo** en sesiones largas: fases pequeñas, contexto acotado, menos “el agente olvidó lo del mensaje 40”.

**¿Deberías usarlo?** Si tus chats son maratones de horas y notas que el modelo se desvía. Para tickets de 1–2 horas, suele ser exceso.  
**¿Solo una parte?** La idea de “plan en XML/tareas de un context window” puedes imitarla en OpenSpec `tasks.md` (tareas chicas). No hace falta GSD completo.  
**No apilar** con BMAD.

---

### Alternativa: skill `refine-requirement` (sin framework)

**En una frase:** una skill vuestra que hace 5–8 preguntas, escribe criterios de aceptación en un MD, y listo — sin OpenSpec ni Spec Kit.

**¿Deberías usarlo?** Solo si **rechazáis** frameworks SDD. Para hotfixes está bien; para features, pierdes el archivo histórico estructurado.  
**Qué reutilizar:** el cuestionario (alcance, fuera de alcance, AC, riesgos) puede ser el *contenido* de `/opsx-explore` aunque uses OpenSpec.

---

### Alternativa: pegar el NL crudo al agente

**En una frase:** el ticket va directo al chat.

**¿Deberías usarlo?** Typo, copy, “cambia este color”, hotfix de una línea.  
**No** para features con reglas de negocio. Ahí es donde nace el retrabajo.

---

### Conclusión recomendada (Paso 1)

**Camino: OpenSpec** (`explore` → `propose` → revisar → `apply` → `archive`).  
**Actívalo si:** features / tickets con reglas.  
**Sáltalo si:** cambio trivial.  
**No combines** dos frameworks SDD.  
**Extra opcional:** hábitos estilo Superpowers *solo al codear*.

---

## Paso 2 — Entender el proyecto

**El problema humano:** “¿En qué archivos se usa este hook?” Si el agente hace grep a ciegas, gasta tiempo y tokens. Quieres un **mapa del código** que responda rápido — y, antes del PR, “¿qué más podría romperse?”.

Hay dos mundos distintos:

- **Mapa de código** → quién llama a quién (CBM / CodeGraph / CRG).  
- **Mapa de documentos** → READMEs, PDFs, specs (Graphify).  

No los mezcles en la cabeza: uno no sustituye al otro.

### CBM — codebase-memory-mcp (recomendado)

**En una frase:** un programa local que **indexa tu repo como grafo** y se lo ofrece al agente por MCP. Tú (o el agente) preguntáis “quién usa `useCheckoutCoupon`” y os devuelve símbolos, archivos y caminos — no un muro de texto.

**Fuente:** [DeusData/codebase-memory-mcp](https://github.com/DeusData/codebase-memory-mcp).

**Analogía:** como el “Find references” del IDE, pero pensado para que el **agente** lo use en serie (búsqueda → traza → snippet → impacto del diff).

**Cómo se siente un martes:**

1. Una vez: instalar el binario y `index_repository` sobre el monorepo.  
2. Mientras codeas: el agente llama a `search_graph` / `trace_path` en vez de 20 greps.  
3. Antes del PR: `detect_changes` mira tu diff git y te dice símbolos/archivos tocados y riesgo.

| Tool | En humano | ¿Te sirve a ti? |
|------|-----------|-----------------|
| `index_repository` | “Construye el mapa” | Sí, una vez / cuando el índice esté viejo |
| `search_graph` | “Busca este símbolo o idea” | Sí |
| `trace_path` | “Quién llama / qué llama” | **Sí — tu pregunta del hook** |
| `get_code_snippet` | “Muéstrame el código de esa función” | Sí (archivo + contexto) |
| `detect_changes` | “Con este diff, ¿qué se ve afectado?” | **Sí — commits y PRs** |
| `get_architecture` | “Explícame el mapa gordo” | Onboarding / rarezas |
| `semantic_query` | “Algo que haga X aunque no sepa el nombre” | Útil; no sustituye `trace_path` |

**Respuesta directa a tu duda anterior:** CBM (y similares) **sí** apuntan a archivos y te permiten bajar al código concreto. AIC **no** hace ese trabajo: AIC solo elige *qué meter en el prompt*.

**¿Deberías usarlo?** **Sí, día 1** para el stack de empresa.  
**¿Solo una parte?** Sí: en la config MCP / AGENTS, lista solo las 5–6 tools de arriba para que el agente no se pierda entre 15.  
**Qué reutilizar en skills:** tu skill de PR puede decir “antes del body, corre `detect_changes` y resume el blast radius”.

**Ventajas:** local; barato tras indexar; alineado a agentes.  
**Desventajas:** no entiende PDFs; hay que mantener el índice fresco; no es perfecto en todos los lenguajes.

---

### Alternativa: CodeGraph

**En una frase:** otro índice local de código, pero la filosofía es **una herramienta principal** (`codegraph_explore`): le preguntas en lenguaje natural y te devuelve código + caminos de llamada + radio de impacto.

**Cómo se siente:** menos menú de tools, más “pregunta y ya”. Bien si odias configurar 15 nombres MCP.

**¿Deberías usarlo?** Solo si pruebas CBM y la UX te resulta pesada. Es **sustituto** de CBM, no complemento.  
**¿Solo una parte?** El CLI (`codegraph callers`, `impact`, etc.) existe, pero el producto empuja al `explore` único — reutiliza esa idea en AGENTS (“una consulta de mapa por tarea”).  
**Telemetría:** revisa opt-out antes de entornos estrictos.

---

### Alternativa: code-review-graph (CRG)

**En una frase:** grafo orientado a **review e impacto**: “dame el contexto mínimo para revisar este PR”, “qué flujos toca este cambio”.

**Cómo se siente:** ideal si tu dolor no es tanto “encontrar el hook” sino “revisar PRs ajenas sin leer el monorepo entero”.

**¿Deberías usarlo?** Si sois un equipo con mucho review formal y poco “navegación diaria”. Para *tu* ritual (tú implementas + abres PR), CBM con `detect_changes` suele bastar.  
**¿Solo una parte?** Sí: filtrar tools a `detect_changes` + `get_review_context` + `query_graph`.  
**Pick-one** frente a CBM/CodeGraph.

---

### Alternativa: Serena (fase posterior)

**En una frase:** le da al agente poderes de **IDE por símbolo**: rename real vía language server, find references, reemplazar el cuerpo de una función con más seguridad que un search-replace tonto.

**¿Deberías usarlo día 1?** **No.** Primero mapa (CBM). Serena brilla cuando ya sabes *qué* renombrar.  
**¿Solo una parte?** Úsala solo para refactors; no como buscador general del repo.  
**Licencia:** la app es GPL — cuidado si empaquetáis/redistribuís; usarla como MCP en tu máquina es el caso típico.  
**No es pick-one con CBM:** es capa distinta (edición semántica vs grafo).

---

### Graphify (opcional — docs, no código)

**En una frase:** construye un grafo de **conocimiento del proyecto** que puede incluir markdown, PDF, incluso media — y luego preguntas con `graphify query` / `path` / `explain`.

**Fuente:** [Graphify-Labs/graphify](https://github.com/Graphify-Labs/graphify) (CLI `graphify`, PyPI `graphifyy`).

**Analogía:** un mapa de la *documentación y el conocimiento*, no el “Find references” del TypeScript.

**Cómo se siente:** útil cuando preguntáis “¿qué dice el modelo de datos en los apuntes?” o “¿qué acordamos en la spec de pagos?”. Menos útil para “¿quién importa este hook?”.

**Comandos que importan:** `graphify .`, `graphify . --update`, `graphify query "…"`, `graphify path "A" "B"`, `graphify explain "Nodo"`. En haui-deck ya hay skills `deck-graphify-*` si lo tenéis cableado.

**Relación con OpenSpec:** OpenSpec *escribe* los MD del change; Graphify *puede indexarlos* después para consultarlos en masa. Si solo tenéis 3 archivos en `openspec/changes/`, Read basta — no hace falta Graphify.

**¿Deberías usarlo?** **Omitir día 1** en el stack de features de empresa. **Sí** si el dolor es corpus documental (academia, PDFs, wikis largas).  
**¿Solo una parte?** Indexar solo `docs/` u `openspec/` (un “block” de scope), no todo el monorepo de código.

---

### Conclusión recomendada (Paso 2)

**Camino: CBM.**  
**Graphify: no**, salvo docs pesados.  
**No combines** CBM + CodeGraph + CRG.  
Serena = más adelante, para renames.

---

## Paso 3 — Empaquetar contexto (casi siempre sobra)

**El problema humano (que a menudo no tienes):** el modelo se ahoga porque le meten demasiado código irrelevante.

**Lo que la gente confunde:**  
- CBM responde *dónde está*.  
- Un “packer” responde *qué archivos pego en el prompt de golpe*.

En Cursor, el agente ya puede buscar y leer archivos. Si además tienes CBM, **casi nunca necesitas un packer**.

### Opción recomendada: ninguno

**En una frase:** no instales nada extra en esta capa.

**¿Deberías usarlo?** **Sí — es el default.**  
**Cuándo dejar de creerlo:** si tras CBM sigues viendo chats que se llenan de archivos inútiles y el modelo “alucina por exceso”. Ahí pruebas AIC, no Repomix.

---

### Alternativa: AIC (Agent Input Compiler)

**En una frase:** un MCP que, ante tu mensaje, intenta **adivinar la intención**, elegir archivos relevantes, quitar secretos/ruido y **comprimir** hasta un presupuesto de tokens.

**Fuente:** [Jatbas/agent-input-compiler](https://github.com/Jatbas/agent-input-compiler).

**Cómo se siente:** capa invisible “antes” del razonamiento. No te dice callers; te prepara un *paquete*.

**¿Deberías usarlo?** Solo en monorepos enormes y *después* de CBM.  
**¿Solo una parte?** Si el producto permite hooks “compilar al inicio de cada mensaje”, úsalo así; no lo uses como buscador.  
**Riesgo:** si clasifica mal, faltan archivos — tienes que pedir ampliación.

---

### Alternativa: Repomix

**En una frase:** “exporta el repo (o un glob) a un solo XML/Markdown” para pegárselo a un modelo o a otro humano. Muy citado en la comunidad.

**Cómo se siente:** genial para *una* consulta one-shot (“revisa este módulo completo en ChatGPT”). Malo como cerebro diario del agente (demasiados tokens, sin grafo).

**¿Deberías usarlo?** Handoff / auditoría puntual. **No** en el loop Cursor de cada feature.  
**Qué reutilizar:** la idea de “pack reproducible de estos paths” en una skill de handoff, no en cada commit.

---

### Alternativa: code2prompt

**En una frase:** CLI/TUI en Rust que arma un prompt con **plantillas** (Handlebars), cuenta tokens, respeta `.gitignore`, y puede meter **diffs/logs de git**. Familia packer, otro UX.

**Fuente:** [mufeedvh/code2prompt](https://github.com/mufeedvh/code2prompt).

**Cómo se siente:** más “script/plantilla” que AIC. Útil si quieres *siempre* el mismo formato de prompt (por ejemplo: árbol + diff de la rama + archivos de `src/payments/**`).

**¿Deberías usarlo?** Scripts de review / handoff. **No** como sustituto de CBM.  
**MCP:** hay prototipo aparte; el CLI estable es lo maduro.  
**¿Solo una parte?** Quedarte con templates + git diff para alimentar el body de la PR es una idea reusable en `gh-pr-ship` *sin* depender de code2prompt.

---

### Alternativa: files-to-prompt

**En una frase:** concatenar archivos elegidos. Mínimo.

**¿Deberías usarlo?** Casi nunca si ya tienes Cursor. Solo automatizaciones tontas.

---

### Conclusión recomendada (Paso 3)

**Camino: ninguno.**  
**Si duele de verdad:** AIC.  
**Si exportas una vez:** Repomix o code2prompt.  
**Nunca** un packer en lugar de CBM.

---

## Paso 4 — Memoria entre sesiones / editores

**El problema humano:** ayer acordasteis “no tocar el endpoint legacy”; hoy otro compañero abre Windsurf y el agente no se entera.

**Ojo:** esto **no** es el mapa del código. Es *decisiones, preferencias, hilos de conversación*.

### Opción recomendada: ADR + AGENTS.md + archive de OpenSpec

**En una frase:** lo importante vive en **git**, en markdown que cualquiera (y cualquier agente) puede leer.

- `AGENTS.md` / reglas del repo → “cómo trabajamos aquí”.  
- ADR cortos → “decidimos X porque Y”.  
- `openspec/` archivado → “qué features acordamos”.

**Cómo se siente:** aburrido y fiable. Mañana no dependes de que un MCP estuviera encendido.

**¿Deberías usarlo?** **Sí, día 1** — y puede ser *suficiente para siempre* si el equipo escribe dos líneas cuando decide algo.  
**Qué reutilizar:** una skill `adr-add` que appende plantilla; vuestra `refine-requirement` / OpenSpec ya alimentan esto.

---

### Alternativa: Engram

**En una frase:** un binario (Go) con SQLite que el agente usa para **recordar y recuperar** notas entre sesiones y entre editores (`engram setup cursor`, etc.).

**Fuente:** [Gentleman-Programming/engram](https://github.com/Gentleman-Programming/engram).

**Pago:** **self-host = gratis (MIT)**. Hay ofertas “cloud” de memoria tipo Engram de terceros — eso sí puede ser de pago. No confundas el binario local con un SaaS.

**Cómo se siente:** el agente hace `remember` (“el revisor de pagos es Ana”) y mañana en otro IDE hace `recall`. Encaja si **saltáis de editor** de verdad.

**¿Deberías usarlo?** Solo si el dolor multi-editor es real (tú lo mencionaste). Si casi siempre estás en Cursor y las decisiones van a git, **no hace falta**.  
**¿Solo una parte?** Usarlo solo para preferencias de equipo (revisor default, labels preferidas) y dejar arquitectura en OpenSpec/ADR.  
**Pick-one** frente a Agent Knowledge / TINM.

---

### Alternativa: Agent Knowledge

**En una frase:** una base de conocimiento en markdown **sincronizada por git**, más búsqueda sobre transcripts de varios editores (Cursor, Claude Code, etc.).

**Fuente:** [keshrath/agent-knowledge](https://github.com/keshrath/agent-knowledge).

**Cómo se siente:** más “wiki de equipo + historial de chats” que “notitas del agente”. Bien si queréis que el conocimiento sea reviewable en PRs.

**¿Deberías usarlo?** Si el equipo quiere el vault en git y buscar “¿qué dijimos en la sesión del jueves?”. Más setup que Engram.  
**¿Solo una parte?** El vault MD git-synced es reusable sin toda la maquinaria de session search.

---

### Alternativa: TINM

**En una frase:** protocolo abierto (PCP, JSON en disco) para memoria cross-vendor, con adapters (algunos aún beta).

**Fuente:** [momo590/tinm](https://github.com/momo590/tinm).

**¿Deberías usarlo?** Experimentación. **No** como default de empresa mañana.  
**¿Solo una parte?** La idea “un archivo de memoria por proyecto en disco abierto” — podéis imitarla con notes MD.

---

### Alternativa: notes MD sueltos

**En una frase:** un `notes.md` donde el agente hace append.

**¿Deberías usarlo?** MVP de 10 minutos. Mejora natural: pasar a ADR cuando duela el caos.

---

### Conclusión recomendada (Paso 4)

**Camino: ADR + AGENTS.md + OpenSpec archive** (sin MCP).  
**Engram** solo si el salto de editores os hace perder el hilo cada semana.  
**No combines** varios MCP de memoria.

---

## Paso 5 — Implementar (cómo se juntan las piezas)

Aquí no instalas nada nuevo: usas lo del Paso 1 y 2.

### Ejemplo en humano (ticket inventado)

**ClickUp:** “Si falla el pago, el toast debe mostrar el código de error del proveedor.”

1. **Explore (OpenSpec):** ¿todos los providers? ¿i18n? ¿también en logs?  
2. **Propose:** revisas escenarios (“Given pago Stripe fallido When… Then el toast contiene `code`”).  
3. **CBM:** “busca el toast de pago y el handler de error” → te salen 2–3 archivos, no 30.  
4. **Apply:** el agente implementa la lista de tareas mirando esos archivos.  
5. Opcional: tests primero / mini-review (estilo Superpowers) sin cambiar de framework.  
6. **detect_changes:** resumen de impacto → te servirá para el body de la PR.

Sin Graphify, sin AIC, sin Engram. Eso es el núcleo sano.

### Conclusión recomendada (Paso 5)

**Camino: OpenSpec `apply` + CBM.**  
Añade capas opcionales solo cuando el disparador de la tabla final se cumpla.

---

## Paso 6 — Ship en GitHub (donde más ROI tienes tú)

**El problema humano:** siempre lo mismo — nombre de rama, mensaje que pase Husky, PR con assignee, reviewer, labels… y a veces se te olvida algo.

Aquí **no** hace falta un producto MCP famoso: hacen falta **skills vuestras** + `gh`, que ya conoces.

### Qué skills proponer (contrato)

#### `branch-name`

**Qué hace:** te (o al agente) impone un patrón.

Ejemplo: `feat/CU-abc123-persist-coupon`, `fix/CU-…`, `hotfix/…`, `chore/…`.

**Por qué:** el ID de ClickUp en la rama enlaza trabajo y review; el prefijo dice el tipo en un vistazo.

**¿Solo una parte?** Aunque no automatices la PR, esta skill sola ya ordena el repo.

#### `commit-msg`

**Qué hace:** propone un conventional commit que **pase Husky**. Si el hook falla, se corrige el mensaje — **nunca** `--no-verify` salvo que tú lo pidas.

**¿Reutilizar?** Sí: la misma plantilla puede vivir en el hook y en la skill (una sola fuente de verdad de formato).

#### `pr-labels`

**Qué hace:** elige labels de un catálogo cerrado para no inventar basura.

Propuesta de catálogo (ajusta a lo que ya exista en GitHub):

`feat` · `fix` · `bug` · `hotfix` · `chore` · `docs` · `refactor` · `test` · `deps`

**¿Solo una parte?** Puedes empezar solo con esta skill + checklist mental.

#### `gh-pr-ship`

**Qué hace:** crea la PR “completa”:

- título y body (summary + link ClickUp + test plan)  
- `--assignee @me`  
- `--reviewer …` (pregunta si no hay default)  
- `--label …`  
- opcional: milestone / project  

```bash
gh pr create \
  --title "feat: show payment provider error code in toast" \
  --body "…" \
  --assignee "@me" \
  --reviewer "ana" \
  --label "feat"
```

**Qué reutilizar de la comunidad:** el patrón de skills `create-github-pr` (flags de `gh`); el contenido del body lo alineáis a vuestra empresa.

### Alternativas a la suite de skills

#### Solo PR template del repo

GitHub ya puede abrir la PR con un markdown vacío estructurado. **Menos** automatización (no pone reviewer/labels solo), pero cero skills. Útil como puente.

#### GitHub Action que abre la PR

Tiene sentido en bots/release, no tanto en tu flujo manual diario desde Cursor.

### Conclusión recomendada (Paso 6)

**Camino: skills + `gh`** (rama → commit Husky → PR completa).  
Empieza por `branch-name` + `gh-pr-ship` si quieres el 80/20.  
GitLab: después.

---

## Paso 7 — ClickUp + Teams (tu ritual exacto)

**El problema humano:** ya escribiste el resumen en la PR… y luego lo vuelves a escribir en ClickUp… y otra vez en el canal de Teams etiquetando al revisor. Tres veces lo mismo.

### Pieza: ClickUp MCP

**En una frase:** el agente, con tu login OAuth, puede comentar/actualizar la tarea: “listo para review”, pegar el resumen y el **link de la PR**.

**No hace:** entender tu código. Solo el ticket.

**¿Deberías usarlo?** **Sí**, porque es exactamente tu dolor.  
**Alternativa:** skill que llame a la API de ClickUp con un token — si IT bloquea MCP.  
**Complemento:** sync nativo ClickUp↔GitHub (IDs en branch). Eso **no** sustituye el comentario humano con el resumen; solo enlaza objetos.

### Pieza: Microsoft Teams (webhook o bot)

**En una frase:** un aviso al canal de PRs: link PR + link ClickUp + `@revisor`.

El secreto del webhook vive en variable de entorno (`TEAMS_WEBHOOK_URL`), **nunca** en git.

**¿Deberías usarlo?** **Sí.**  
**Alternativa:** Power Automate si la empresa no permite webhooks simples; o el agente te deja el texto listo para pegar (medio camino).

### Skill pipeline: `ship-notify`

Orquesta Paso 6 → ClickUp → Teams en un solo disparo (“ya terminé la feature, shipea”).

**¿Solo una parte?** Puedes automatizar solo Teams primero (es lo más mecánico) y dejar ClickUp manual una semana.

### Conclusión recomendada (Paso 7)

**Camino: `gh-pr-ship` + ClickUp MCP + Teams webhook** bajo una skill `ship-notify`.  
Eso cierra el circuito que describes.

---

## Camino recomendado completo (copy-paste)

### Día 1

1. **OpenSpec** — explore / propose / apply / archive  
2. **CBM** — index + `trace_path` + `detect_changes` (pocas tools expuestas)  
3. Skills — al menos `branch-name`, `gh-pr-ship`; ideal + `commit-msg`, `pr-labels`, `ship-notify`  
4. **ClickUp MCP** + **Teams webhook**

### Fase 2 (solo si se cumple el disparador)

| Si te pasa esto… | Entonces prueba… | Y no… |
|------------------|------------------|-------|
| Vivís de PDFs / wikis largas | Graphify (solo docs) | Usarlo como mapa de hooks |
| Con CBM aún se ahoga el contexto | AIC | Repomix en cada mensaje |
| Necesitas exportar el repo a otro modelo una vez | Repomix o code2prompt | Sustituir CBM |
| Saltáis de editor y se pierde el acuerdo | Engram self-host | Tres MCP de memoria |
| Renombres masivos frágiles | Serena | Tirar de sed a ciegas |
| Repo nuevo + reglas de equipo fuertes | Spec Kit *en lugar de* OpenSpec | Los dos a la vez |
| Epic enorme / auditoría | BMAD *en lugar de* OpenSpec | Ticket diario con BMAD |

---

## Tabla pick-one (choques)

| Capa | Elige una | Error típico |
|------|-----------|--------------|
| Spec/plan | OpenSpec \| Spec Kit \| BMAD \| Superpowers-primary \| skill-only | Instalar dos “religiones” de specs |
| Código | CBM \| CodeGraph \| CRG | Tener tres mapas |
| Packer | ninguno \| AIC \| Repomix \| code2prompt | Packer en vez de CBM |
| Memoria | ADR/OpenSpec \| Engram \| Agent Knowledge \| TINM \| notes | Memoria MCP + olvidar escribir ADR |
| Forge | `gh` ahora | Dual GitHub+GitLab día 1 |

---

## Para después: GitLab

Misma historia con `glab` / MCP de GitLab y skills espejo (`mr create`, labels, assignees). ClickUp + Teams no cambian. No forma parte del camino recomendado de este doc.

---

## Fuera / no día 1 (con una razón humana)

| Tool | Por qué aparcarlo |
|------|-------------------|
| ContextAtlas | Quiere ser “la plataforma de contexto entera”; te come el stack modular |
| GitNexus | Licencia a menudo no comercial — pasa por legal |
| Repo Prompt | Producto de pago; primero agota open-source |
| grepai | CBM ya trae búsqueda semántica |
| Aider repo-map | Solo vive dentro de Aider; no te sirve en Cursor tal cual |

---

## Fuentes

- OpenSpec: https://github.com/Fission-AI/OpenSpec  
- Spec Kit: https://github.com/github/spec-kit  
- BMAD: https://github.com/bmad-code-org/BMAD-METHOD  
- CBM: https://github.com/DeusData/codebase-memory-mcp  
- Graphify: https://github.com/Graphify-Labs/graphify  
- AIC: https://github.com/Jatbas/agent-input-compiler  
- code2prompt: https://github.com/mufeedvh/code2prompt  
- Engram: https://github.com/Gentleman-Programming/engram  
- Agent Knowledge: https://github.com/keshrath/agent-knowledge  
- TINM: https://github.com/momo590/tinm  
- `gh pr create`: https://cli.github.com/manual/gh_pr_create  

Catálogo técnico previo: [`propuestas.md`](propuestas.md).
