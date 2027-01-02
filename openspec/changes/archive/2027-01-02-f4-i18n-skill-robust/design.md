## Decisiones

**Guardián de escrituras.** Opciones: (a) reutilizar `assertRealInside` de `haui-config.mjs`; (b) helper local en `i18n.mjs`. Se elige (b): el otro change edita `haui-config.mjs` en paralelo y el guardián necesita dos raíces permitidas (la app y, en un Turborepo, el proyecto, donde vive el lock). El helper resuelve con `realpath` el destino si existe (incluido un enlace roto, que se rechaza) o su ancestro existente más profundo, y lo compara con el `realpath` de las raíces. `apply` y `tidy` comprueban todo antes de escribir (`preflight`).

**Lectura de `locales`.** Opciones: (a) regex sobre todo el texto; (b) localizar el objeto de configuración y mirar solo su primer nivel. Se elige (b): un señuelo anterior, un texto o un objeto anidado ya no cuentan. `readLiterals` devuelve además las posiciones para que `proxy.ts` se reescriba exactamente ahí.

**`__proto__` en diccionarios.** Escribirlo como clave normal es imposible en JavaScript (fija el prototipo y la clave se pierde), así que se rechaza con archivo y línea. Como nombre de carpeta de ámbito sí se admite y se emite como clave calculada.
