## Decisiones

- **Modo opcional**: la ausencia de `routing` deja el comportamiento actual intacto (pruebas existentes sin cambios).
- **La URL es la verdad en modo URL**: `resolve` no se usa (el proxy no puede esperar al backend); `persist.save` sí se llama al cambiar de idioma y la cookie solo decide a dónde redirige `/`.
- **`next/root-params`**: el getter (`lang`) lo importa el proyecto porque su nombre sale de la carpeta `[lang]`; la librería lo recibe en la config. Verificar en `node_modules/next/dist/docs/app/api-reference/functions/next-root-params.md` si hace falta alguna bandera experimental y documentarla.
- **Proxy**: `proxy.ts` en Next 16 (antes `middleware`); el `matcher` debe ser literal en el archivo del proyecto, así que la librería solo exporta la función y `i18nMatcher` como texto de referencia para copiar.
- **Seguridad**: el destino de la redirección se construye con un idioma de la lista, la ruta original normalizada a un solo `/` inicial y la query tal cual; nunca con datos del cliente como host.
- **SEO**: `alternates` devuelve rutas relativas (`metadataBase` las vuelve absolutas) con `x-default` apuntando a `defaultLocale`.
- **Cliente**: quitar el prefijo actual y poner el nuevo con `usePathname()`; un idioma inexistente no navega.
- **Ejemplo nuevo** en lugar de migrar `usage/nextjs`: ese proyecto y su e2e esperan rutas sin prefijo.
