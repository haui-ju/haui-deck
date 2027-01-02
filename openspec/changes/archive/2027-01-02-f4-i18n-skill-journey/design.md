## Decisiones

- **`locale.map.ts`.** Opción A: conservar `mapLocale` y `mapLocales` (dos símbolos principales, ninguno importado en un proyecto recién creado, y el archivo no puede llamarse como su símbolo). Opción B: exportar solo `LOCALE_MAP` (constante en mayúsculas, no cuenta como símbolo principal) y que `saveLocale` lo consuma para validar el idioma. Se elige B: cumple `one-main-symbol` y `exports-have-consumer` desde `init`, y el selector de idioma usa `LOCALE_MAP[code]`. La estructura que `check`/`tidy` sincronizan no cambia.
- **Nota de alias en Vite.** Opción A: texto genérico «en tsconfig». Opción B: detectar solution-style y mostrar el fragmento exacto. Se elige B; el texto es fijo, el script solo interpola el archivo y `<src>`.
- **Raíz de Turborepo sin `--app`.** El mensaje viene de `haui-config.mjs` (fuera de alcance); `i18n.mjs` lo envuelve y añade un comando exacto por app.
