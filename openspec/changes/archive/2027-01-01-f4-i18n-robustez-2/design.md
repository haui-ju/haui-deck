## Decisiones

- Sin cambios de API salvo `saveTimeout` (nuevo, opcional) y el tipo `Loaders` más estricto (todos los idiomas).
- Cada arreglo lleva una prueba que reproduce el hallazgo de la campaña (y falla sin el arreglo).
- La validación lanza `Error` con el nombre de la opción y el valor recibido; nunca corrige en silencio.
- Este change no toca el modelo de idioma inicial (backend como fuente de la verdad, guardado pendiente, reintento en cliente): eso es F4.62 y se construye encima.
