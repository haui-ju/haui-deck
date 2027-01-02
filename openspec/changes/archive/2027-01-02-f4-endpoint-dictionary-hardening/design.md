## Decisiones

| Tema | Opciones | Decisión |
| --- | --- | --- |
| Validar la ruta | (a) sanear (quitar `..`); (b) rechazar con error JSON | (b): sanear escondería un spec hostil; el error no escribe nada |
| Límite de escritura | (a) la raíz del proyecto; (b) `docs.endpoints` resuelto, con `realpath` del ancestro existente | (b): así `.claude/rules/` queda fuera aunque esté dentro del proyecto |
| Config de `init-services` | (a) reserializar el YAML; (b) editar el bloque `services:` en el texto y verificar el resultado releyéndolo | (b): conserva comentarios, como `ensure-haui-deck.mjs set` |
| Texto al TS | (a) validar nombres; (b) validar el especificador y escapar todo literal | (b) para `--import`; el escape cubre nombres de vista y claves |
