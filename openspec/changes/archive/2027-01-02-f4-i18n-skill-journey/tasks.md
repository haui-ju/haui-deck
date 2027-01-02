## 1. Especificación

- [x] 1.1 Delta `front-i18n` de F4.87 (verificación: `openspec validate f4-i18n-skill-journey`)

## 2. Skill

- [x] 2.1 `--write-next-config` apaga `partialPrefetching` y los textos de las salidas lo mencionan (verificación: `node tests/front-rules/i18n.test.mjs`, F4.87-1)
- [x] 2.2 Nota fija de alias para Vite con detección solution-style y fragmentos exactos (verificación: F4.87-2)
- [x] 2.3 Todo comando de Turborepo lleva `--app` y la raíz sin `--app` da un comando por app (verificación: F4.87-3)
- [x] 2.4 Plantillas `saveLocale` con alias, `locale.map.ts` con `LOCALE_MAP` y `I18nAppProvider` con prettier (verificación: F4.87-4)

## 3. Documento y cierre

- [x] 3.1 `i18n.md` y SKILL.md con el contrato nuevo
- [x] 3.2 `openspec validate f4-i18n-skill-journey` y `node tests/front-rules/i18n.test.mjs`
