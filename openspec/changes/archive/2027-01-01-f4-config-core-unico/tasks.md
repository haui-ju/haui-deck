## 1. Especificación

- [x] 1.1 Deltas de los specs afectados (`endpoint-init` primero: MODIFIED del requisito que dice que `init` escribe `services.<alias>.spec` y `core:`; copiar completo con todos sus escenarios)

## 2. Código

- [x] 2.1 `init-services.mjs`: no escribir `core:`; leer `paths.core` (con respaldo a `core:` de raíz) y eliminar la clave duplicada al escribir; informar `removed`
- [x] 2.2 Los demás scripts de `deck-front-endpoint` que lean `config.core` usan `paths.core` (buscar con `grep -rn "\.core\b\|core:" suit/front/deck-front-endpoint/scripts`)
- [x] 2.3 Pruebas: init sin `core:`; config viejo con `core:` se migra; monorepo sin `paths.core` da un mensaje claro

## 3. Docs y usage

- [x] 3.1 `SKILL.md`, `references/init.md`, README.md del catálogo (fila de `deck-front-endpoint`) y `docs/` sin `core:` de raíz
- [x] 3.2 Migrar `project/usage/{react,nextjs,nestjs}/.haui-deck/config.yaml` (quitar `core:` de raíz si existe) y comprobar que `/deck-front-endpoint index` sigue funcionando en los dos usage
- [x] 3.3 `pnpm test` y `openspec validate f4-config-core-unico`
