# haui-deck

Skills, reglas y hooks de Claude Code que estandarizan cómo programa Fer: se instalan en cualquier proyecto en vez de repetir los estándares en cada chat. Convenciones del repo: [`CLAUDE.md`](CLAUDE.md).

## Instalación

```bash
npx skills add haui-ju/haui-deck/suit/core -a claude-code
npx skills add haui-ju/haui-deck/suit/front -a claude-code
npx skills add haui-ju/haui-deck/suit/meta -a claude-code     # solo mantenedores
npx skills update
```

`npx skills add` no ejecuta nada después de instalar: hay que correr `/deck-core-init`, revisar y aprobar las rutas con `/deck-core-init approve`, y luego `/deck-core-rules` y `/deck-front-rules` (y `/deck-front-tooling`) una vez: las skills que escriben se niegan mientras las rutas no estén aprobadas.

## Catálogo (en el orden en que se usan y se leen)

Única tabla del repo con todas las skills; cada `SKILL.md` es la fuente de lo que hace.

| # | Suit | Skill | Slash | Qué hace |
|---|------|-------|-------|----------|
| 1 | core | `deck-core-init` | `/deck-core-init` | Crea `.haui-deck/config.yaml` (con las rutas detectadas, que apruebas tú) e instala la regla y el hook de «`DOMAIN.md` primero» |
| 2 | core | `deck-core-add` | `/deck-core-add <lib>` | Mueve una librería del catálogo (`api`, `i18n`…): propone las dependencias que faltan, instala con tu aprobación y copia sin pisar ediciones |
| 3 | core | `deck-core-rules` | `/deck-core-rules` | Copia la regla de arquitectura común a cualquier proyecto TypeScript (`architecture-base.md`) a `.claude/rules/` sin pisar ediciones |
| 4 | front | `deck-front-rules` | `/deck-front-rules` | Copia las reglas de código a `.claude/rules/` sin pisar ediciones |
| 5 | front | `deck-front-tooling` | `/deck-front-tooling` | oxlint, prettier y test de arquitectura que hacen cumplir las reglas |
| 6 | front | `deck-front-endpoint` | `/deck-front-endpoint init \| doc \| core \| index` | Flujo de endpoints en una skill: `init` registra los servicios (`services:` en `config.yaml`; `init hook` instala el que refresca `queries.yml`), `doc` genera `docs/endpoints/<servicio>/<versión>/…md` desde OpenAPI, `core` crea `core/<servicio>/<raíz>/<versión>/…/<acción>.<método>/` desde ese doc e `index` traza core ↔ docs ↔ vistas (`queries.yml`) |
| 7 | front | `deck-front-domain-doc` | `/deck-front-domain-doc` | `DOMAIN.md` de una vista o recurso de core |
| 8 | front | `deck-front-view-dictionary` | `/deck-front-view-dictionary` | `dictionary.tsx` de una vista sobre el `dictionary.ts` del core, con claves `i18n` |
| 9 | front | `deck-front-i18n` | `/deck-front-i18n [init \| sync \| add-broadcast-channel]` | Opcional: `init` crea las plantillas de i18n (`config.ts`, `locale.map.ts`, idioma base, action de Next) sin pisar nada; `add-broadcast-channel` sincroniza el idioma entre pestañas (requiere `@haui-ju/web`, ver `deck-front-web`); `sync` deja los demás idiomas iguales al principal (traduce, borra los de idiomas quitados) y genera `generated.ts` |
| 10 | front | `deck-front-web` | `/deck-front-web init broadcast-channel` | Opcional: `init broadcast-channel` crea `src/web/broadcast-channel/` (`channels.type.ts`, `config.ts`) y carga la config al iniciar; si falta `@haui-ju/web` indica `/deck-core-add web` |
| — | meta | `deck-meta-review-skill` | `/deck-meta-review-skill` | Auditoría de las skills de este repo antes de mergear (solo mantenedores) |

## Documentos

- [`docs/ROADMAP.md`](docs/ROADMAP.md): el plan (MVPs, características, estado).
- [`docs/SOLUTIONS.md`](docs/SOLUTIONS.md): decisiones y quién es dueño de qué.
- Las reglas comunes viven en [`suit/core/deck-core-rules/assets/rules/`](suit/core/deck-core-rules/assets/rules/) y las de frontend en [`suit/front/deck-front-rules/assets/rules/`](suit/front/deck-front-rules/assets/rules/).
