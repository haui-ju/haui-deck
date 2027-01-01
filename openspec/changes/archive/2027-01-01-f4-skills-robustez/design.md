## Decisiones

- `resolveRoot` vive en `haui-config.mjs` (copias idénticas) y todas las skills lo importan de ahí; ninguna mantiene su propia versión.
- La carpeta de código de una app es `src` si existe `src/app` o `src/`, si no la raíz de la app; el resto de rutas se deriva de ella.
- Los peers se instalan con la versión declarada en el `peerDependencies` del paquete del catálogo, previa aprobación (mismo flujo que las dependencias).
- El token solo se lee para saber si existe; nunca se muestra ni se copia.
