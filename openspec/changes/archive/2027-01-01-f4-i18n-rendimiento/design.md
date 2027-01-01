## Decisiones

- **Compilar una vez**: los textos salen de diccionarios (finitos), así que la caché `Map<string, partes>` queda acotada por el tamaño de los diccionarios cargados; no se cachea nada que venga del usuario. `parts()` (para `t.rich`) reutiliza las mismas partes, rellenando los valores en cada llamada.
- **Reglas numéricas**: un `WeakMap<objetoEntrada, ReglaParseada[]>` evita ejecutar el regex de las claves en cada llamada.
- **Traductor compartido**: la clave de la caché es el objeto diccionario (los diccionarios son estables mientras el idioma no cambie); al cambiar de idioma el objeto cambia y se crea otro. No se cachea el traductor con `rich` por separado: el actual ya es el mismo objeto con `rich`.
- **Garantía**: una prueba compara la salida nueva con la anterior sobre un conjunto amplio de casos (placeholders repetidos, ausentes, reglas `=`, `<`, `<=`, `>`, `>=`, `other`, `{value}`, texto sin placeholders, claves inexistentes) y una prueba de identidad (`useT('x')` dos veces → el mismo `t`).
