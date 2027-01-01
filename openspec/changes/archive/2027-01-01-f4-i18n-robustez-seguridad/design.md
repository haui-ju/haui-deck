## Decisiones

- **Leer nunca lanza**: `read()` devuelve `undefined` ante cualquier fallo; el caso malformado no se reporta a `onError` (es ruido del navegador, no un error del proyecto).
- **Guardar en orden, gana el último**: una cola de promesas (`saving = saving.then(() => save(locale))`) y una comprobación de `requests` antes de encolar. Un `save` que falla no impide el siguiente; el resultado de `setLocale` refleja su propio `save`.
- **Normalización**: `matchLocale` ya existe (`pt-BR` → `pt`, sin distinguir mayúsculas); se usa sobre el valor de `resolve` y sobre el guardado. Un valor no reconocible sigue cayendo al respaldo (no lanza).
- **`Secure`** solo se agrega en https; en http (desarrollo) no, para no perder la cookie.
- **Validación del servidor**: la plantilla de Next importa el mapa de cargadores (`../generated`) y comprueba `Object.hasOwn(loaders, locale)`; no usa `config.ts` para evitar un ciclo con la propia action. Es una defensa mínima: la autenticación sigue siendo del usuario (`TODO`).
