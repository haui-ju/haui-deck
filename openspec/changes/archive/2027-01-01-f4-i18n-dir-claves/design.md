## Decisiones

- **`dir` por idioma base, sin `Intl`**: una lista fija y testeable (`Intl.Locale.getTextInfo` no existe en todos los motores). Un idioma con subetiqueta de escritura (`ku-Arab`, `pa-Arab`) se trata por la subetiqueta si es `Arab`, `Hebr`, `Thaa`, `Syrc` o `Nkoo`.
- **Aviso por clave, una vez**: un `Set` por instancia con `${locale}:${key}`; el aviso nunca lanza. La detección ocurre donde hoy se devuelve la clave (`Translate`), que recibe un callback opcional `onMissing(key)`; `useT`, `I18n.translator()` y `getT` lo pasan con el idioma activo.
- **Traductores compartidos**: el traductor cacheado por diccionario (F4.48) incluye el callback de su instancia de `I18n` en la clave de caché o la recibe por contexto; no se crea un traductor por llamada.
- **Desarrollo vs producción**: se decide con `process.env.NODE_ENV` (lo reemplazan Vite y Next en los paquetes). Sin `process` disponible se asume producción (sin aviso por consola).
