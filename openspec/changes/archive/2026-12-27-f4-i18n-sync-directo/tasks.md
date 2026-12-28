## 1. Estándar y script (F4.34)

- [x] 1.1 `suit/front/deck-front-rules/assets/rules/i18n.md`: el idioma por defecto gana; solo `edited` se respeta — verificar con `pnpm test`
- [x] 1.2 `i18n.mjs`: `retranslate` en `status` y pruebas de los tres escenarios — verificar con `node tests/front-rules/i18n.test.mjs`

## 2. Skill e instalación (F4.34)

- [x] 2.1 `SKILL.md`: tabla de estados sin preguntas y línea de cierre con lo pisado — verificar con `/deck-meta-review-skill`
- [x] 2.2 Reinstalar `deck-front-i18n` y `deck-front-rules` en la raíz y en `usage/react` — criterio de salida: cambiar `nav.logout` en `usage/react` con `en` corregido a mano y comprobar que `sync` lo retraduce sin preguntar

## 3. Cierre

- [x] 3.1 `pnpm test` en verde; ROADMAP F4.34 ✅; archivar el change
