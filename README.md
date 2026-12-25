# haui-deck

Skills, reglas y hooks de Claude Code que estandarizan cómo programa Fer: se instalan en cualquier proyecto en vez de repetir los estándares en cada chat. Convenciones del repo: [`CLAUDE.md`](CLAUDE.md).

## Instalación

```bash
npx skills add haui-ju/haui-deck/suit/core -a claude-code
npx skills add haui-ju/haui-deck/suit/front -a claude-code
npx skills add haui-ju/haui-deck/suit/meta -a claude-code     # solo mantenedores
npx skills update
```

`npx skills add` no ejecuta nada después de instalar: hay que correr `/deck-core-init` y `/deck-front-rules` una vez.

## Catálogo (en el orden en que se usan y se leen)

Única tabla del repo con todas las skills; cada `SKILL.md` es la fuente de lo que hace.

| # | Suit | Skill | Slash | Qué hace |
|---|------|-------|-------|----------|
| 1 | core | `deck-core-init` | `/deck-core-init` | Crea `.haui-deck/config.yaml` (con las rutas detectadas, que apruebas tú) e instala la regla y el hook de «`DOMAIN.md` primero» |
| 2 | core | `deck-core-add` | `/deck-core-add <lib>` | Mueve una librería del catálogo (`api`, `i18n`…): propone las dependencias que faltan, instala con tu aprobación y copia sin pisar ediciones |
| 3 | front | `deck-front-rules` | `/deck-front-rules` | Copia las reglas de código a `.claude/rules/` sin pisar ediciones |
| 4 | front | `deck-front-tooling` | `/deck-front-tooling` | oxlint, prettier y test de arquitectura que hacen cumplir las reglas |
| 5 | front | `deck-front-endpoint-doc` | `/deck-front-endpoint-doc` | OpenAPI → `docs/endpoints/<servicio>/<versión>/…md` |
| 6 | front | `deck-front-core-make` | `/deck-front-core-make` | Doc de un endpoint → `core/<recurso>/<versión>/<acción>.<método>/` |
| 7 | front | `deck-front-endpoint-index` | `/deck-front-endpoint-index` | Traza core ↔ docs ↔ vistas; instala el hook que la mantiene al día |
| 8 | front | `deck-front-domain-doc` | `/deck-front-domain-doc` | `DOMAIN.md` de una vista o recurso de core |
| 9 | front | `deck-front-i18n` | `/deck-front-i18n` | Opcional: valida `libs.i18n`, genera `locales.ts` y los demás idiomas desde el principal (la librería la mueve `/deck-core-add i18n`) |
| — | meta | `deck-meta-review-skill` | `/deck-meta-review-skill` | Auditoría de las skills de este repo antes de mergear (solo mantenedores) |

## Documentos

- [`docs/ROADMAP.md`](docs/ROADMAP.md): el plan (MVPs, características, estado).
- [`docs/SOLUTIONS.md`](docs/SOLUTIONS.md): decisiones y quién es dueño de qué.
- Las reglas viven en [`suit/front/deck-front-rules/assets/rules/`](suit/front/deck-front-rules/assets/rules/).
