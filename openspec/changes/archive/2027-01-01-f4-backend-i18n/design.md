## Decisiones

- Estado por sesión en un `Map<string, Session>` en memoria; las pruebas usan una sesión distinta por contexto de navegador, así no se pisan.
- Validación con los DTO de Nest (como `products`), lista de idiomas en una constante.
- `slow` respeta el `AbortSignal` de la petición: si el cliente corta la conexión, se deja de esperar (evita acumular temporizadores).
- Sin autenticación: es un backend de pruebas; se documenta.
