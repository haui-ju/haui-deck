---
'@haui-ju/i18n': minor
---

`useT(ámbito)` y `getT(config, ámbito)`: el `t` devuelto usa claves relativas al ámbito (`useT('billing.invoices')` → `t('header.title')`), con el ámbito y las claves tipados desde `Register`. Sin ámbito (`useT()`, vacío, `null` o `undefined`) es el ámbito raíz (`src/i18n-app/`) y, en los tipos, ya no acepta claves completas de otros ámbitos. Nuevos tipos exportados: `ScopeName` y `ScopeMessages`.

`persist` rechaza mezclar sus formas (`{ storage: 'cookie', maxAge: 60 }` ya no compila: `maxAge` va dentro de `storage`), y `createI18n` documenta cada opción con `@param`.
