## 1. Especificación

- [x] 1.1 Deltas en `specs/front-i18n/spec.md` (MODIFIED de "Plantillas iniciales con init" y de los requisitos que asumen una sola app, copiando completos con todos sus escenarios; ADDED: modo URL en init, proxy sincronizado, i18n por app en Turborepo)

## 2. Implementación

- [x] 2.1 `i18n.mjs`: resolución de app, detección del tipo, `--routing`, plantillas de modo URL (config, proxy, saveLocale) y los pasos en `next`
- [x] 2.2 `check`/`sync`: idiomas del proxy iguales a los de `config.ts`
- [x] 2.3 Lock por app en Turborepo
- [x] 2.4 `SKILL.md`: preguntar el modo solo en Next; `--app`

## 3. Pruebas y cierre

- [x] 3.1 Pruebas: init Next sin `--routing` se niega; con `url` genera config con `routing`, proxy y saveLocale validada (y `next` con los pasos); con `cookie` igual que hoy; React no pregunta; proxy desfasado detectado y corregido por `sync`; Turborepo con dos apps y `--app`; `init` dos veces no pisa nada
- [x] 3.2 Reinstalar la skill, `pnpm test`, `openspec validate f4-i18n-init-modo`
