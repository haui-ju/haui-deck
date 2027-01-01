## Decisiones

- **`sid` en cookie** (no localStorage): así el servidor de Next lo lee en `resolve`. Se crea en el cliente con `crypto.randomUUID()` si falta; sin `sid`, `resolve` devuelve `undefined` (respaldo normal).
- **URL del backend** fija en cada app (`http://localhost:5197`), en un solo módulo `src/lib/backend.ts` (o el equivalente que ya exista).
- **Guion por tipo**: apps con cookie → idioma del backend, backend lento (respaldo sin esperar), roto, `bad-locale`, `region`, guardar con `PATCH` (conteo en `GET /v1/control`), doble cambio (solo el último guardado), cookie corrupta. Apps con URL → redirección por cookie/`Accept-Language`, guardar con `PATCH` al cambiar, URL nueva.
- Las pruebas crean una sesión distinta por caso (`sid` aleatorio) para no pisarse.
