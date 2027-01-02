## Decisiones

| Tema | Opciones | Decisión |
| --- | --- | --- |
| Lectura de diccionarios | (a) `vm` con limpieza por regex; (b) lector de literales propio | (b): sin ejecutar nada; error con archivo y línea |
| Comentarios al buscar en `config.ts` | (a) regex sobre el texto crudo; (b) enmascarar comentarios y contenido de textos conservando posiciones | (b): las posiciones sirven para editar el texto original |
| `tidy` y diccionarios de idiomas que salen | (a) borrar; (b) preguntar; (c) copiar a `.haui-deck/i18n/removed/<fecha>/` y borrar | (c): `sync` no pregunta, pero nada se pierde |
| `apply` ante un fallo de escritura | (a) revertir; (b) informar lo escrito y dejar su lock al día | (b): repetir `apply` completa lo que falta |
| Carpeta no importable | (a) escapar el import; (b) rechazar con error JSON | (b) (y el import se escapa igual como defensa) |
| `backedUp` en la salida de `tidy` | (a) siempre; (b) solo si hubo copias | (b): la salida sin cambios no varía |
