## Decisiones

- Orden de resolución de una selección con número: reglas numéricas y claves exactas en el orden escrito, luego la categoría de plural, luego `other`. Así `=0` o `=1` siguen mandando.
- `Intl.PluralRules` se crea una vez por idioma (caché).
- Las categorías solo con números: una selección por texto con la clave `one` sigue siendo exacta.
- No se agrega un `redirect` propio: no podría leer el idioma en server actions; se exporta `localePath` y se documenta.
