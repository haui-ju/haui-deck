## 1. Generador (F4.15)

- [x] 1.1 Lector de `src/i18n/config.ts` (literales) y validación de idiomas; sin archivo, error con sugerencia de `init` — verificar con tests de config inválido
- [x] 1.2 Ámbitos con prefijo por carpeta dueña, incluida `src/i18n-app/` — verificar con test de prefijos
- [x] 1.3 `generate` y `generated.ts` (`loadScopes`, `Register`); `check`/`status` informan `generated` — verificar con test y `prettier --check` sobre el resultado
- [x] 1.4 Idiomas generados con `import type { Translation } from '@haui-ju/i18n'`; se retiran `install` e `index` — verificar con los tests de apply
- [x] 1.5 `init` (plantillas, `--next`, sin pisar) — verificar con test

## 2. Skill y reglas (F4.15)

- [x] 2.1 `SKILL.md` de `deck-front-i18n` reescrita (flujo `init` → `sync` → `generate`) — verificar con `/deck-meta-review-skill` al final
- [x] 2.2 `i18n.md`, `architecture.md`, `code-quality.md`, `state-and-data.md` actualizadas — verificar con `node tests/front-rules/apply-rules.test.mjs`
- [x] 2.3 Specs `front-i18n` y `front-rules` y ROADMAP

## 3. Ejemplo y cierre (F4.15)

- [x] 3.1 `usage/react`: quitar `libs.i18n`, regenerar `generated.ts` con el generador (sin diferencias) — verificar con `pnpm typecheck && pnpm lint && pnpm format:check`
- [x] 3.2 Reinstalar la skill y las reglas en `.claude/` y `pnpm test` de la raíz en verde
