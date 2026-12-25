## Decisiones

- **Un flag general** `paths.approved` (no uno por ruta): se aprueba todo junto, a mano o con `/deck-core-init approve`.
- **YAML mínimo propio** (sin dependencias): los scripts siguen siendo `.mjs` que se copian y ejecutan. Subconjunto: mapas por sangría, listas, listas en línea, escalares, comentarios.
- **Copias idénticas** del módulo en cada skill (las skills se instalan por separado); `tests/config/yaml.test.mjs` falla si alguna difiere de la de `deck-core-init`.
- **Comentarios**: init solo reescribe el archivo si el contenido cambia; `approve` edita solo la línea `approved`. Al reescribir se pierden los comentarios propios.
- **Aprobación se pierde** si init completa rutas que faltaban (el bloque cambió).
- Sin config no hay valores por defecto: las skills que escriben piden `/deck-core-init`.
