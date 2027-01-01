## 1. Especificación

- [x] 1.1 Delta en `specs/i18n-package/spec.md`: ADDED "Traducción eficiente" (salida idéntica; traductor compartido por diccionario y ámbito); MODIFIED solo si un requisito existente lo contradice (copiar completo con todos sus escenarios)

## 2. Implementación

- [x] 2.1 `lib/translate/index.ts`: compilar cada texto una vez (caché), `fill` y `parts` sobre las partes; analizar una vez las claves de reglas numéricas por entrada (`WeakMap`)
- [x] 2.2 `hooks/useT.ts`: traductor compartido por (diccionario, ámbito); `richTranslator`/`scopedTranslator` sin cambios de API
- [x] 2.3 Pruebas: equivalencia de salida con un conjunto amplio de casos (mantener las pruebas actuales y agregar los casos límite nuevos); `useT` dos veces con el mismo ámbito devuelve el mismo `t`; cambiar de idioma devuelve otro

## 3. Cierre

- [x] 3.1 Changeset (patch de `@haui-ju/i18n`), `pnpm -C project/libs check`, `pnpm test`, `openspec validate f4-i18n-rendimiento`
