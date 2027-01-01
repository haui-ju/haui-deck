## Decisiones

- **Un solo helper**: todas las skills usan `resolveApp` y `requirePath` de `haui-config.mjs` (F4.52); ninguna vuelve a leer `paths.*` a mano.
- **App normal sin cambios de comportamiento**: todas las pruebas existentes siguen pasando igual.
- **`@repo/core`**: nombre fijo del paquete del core en Turborepo (decisión de Fer: scope `@repo`). Su estructura interna es la misma de `core.md` bajo `packages/core/src/`.
- **Aprobación**: editar el `package.json` de una app o crear `packages/core/package.json` se muestra y se pide antes; el script solo lo hace con `--write`.
- **Reglas**: el prefijo se calcula de `workspace.apps`; al agregar una app, volver a ejecutar la skill reescribe los globs (manifiesto de hashes: sin pisar ediciones).
