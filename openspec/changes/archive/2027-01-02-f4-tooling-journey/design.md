## Decisiones

| Tema | Opciones | Decisión (2027-01-02, aprobada por el usuario) |
| --- | --- | --- |
| Alias del test de arquitectura | (a) derivarlos leyendo `architecture.md`; (b) lista fija en `support.ts` | (b): el test se instala en el proyecto y no tiene la regla a mano; una prueba del repo compara la lista con `architecture.md` |
| Excepciones de `one-main-symbol` | (a) por archivo (`config.ts`, `generated.ts`…); (b) toda la carpeta `src/i18n/**` y los archivos de convención de Next | (b): la infraestructura del i18n puede crecer sin tocar el test; Next exige `metadata` y `default` en el mismo archivo |
| Cabecera de archivos generados | (a) permitir cualquier comentario en `generated.ts`; (b) solo `// Generado por …` en la primera línea | (b) |
| Plantillas bajo `noUncheckedIndexedAccess` | (a) excluir `tests/` del `tsconfig`; (b) hacer las plantillas estrictas | (b): las apps incluyen `**/*.ts` y no se toca su `tsconfig`; una prueba compila las plantillas con `strict` y `noUncheckedIndexedAccess` usando el `typescript` del repo |
| Turborepo sin `--app` | (a) instalar solo en la app actual; (b) mantener todas y avisar | (b): no cambia el comportamiento; el aviso es fijo y `missingByApp` muestra lo que falta a cada app |
| `.oxlintrc.json` existente | (a) mezclar automáticamente; (b) no tocar y avisar con el comando | (b): mezclar reglas de otro lint es una decisión del usuario |
| Alias en Vite | (a) editar `tsconfig.app.json` y `vite.config.ts`; (b) imprimir los fragmentos exactos | (b): la skill no edita configuración de herramientas |
| Mensaje de aprobación | (a) uno solo; (b) sin config la guía completa, con config solo revisar y aprobar | (b) |
| Notas del catálogo con `--app` | (a) una nota por caso; (b) marcador `{app}` | (b) |
