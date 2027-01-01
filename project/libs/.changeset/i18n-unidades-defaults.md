---
'@haui-ju/i18n': minor
---

Todos los tiempos van en milisegundos: `persist.maxAge` de la cookie deja de ser segundos (antes `maxAge: 20` eran 20 s, ahora `20_000`); el paquete lo convierte a segundos solo al escribir `max-age`. Sin `maxAge` sigue siendo un año (`31_536_000_000`).

Los valores por defecto (`resolveTimeout` 1_500, `loadTimeout` 5_000, `maxAge`, nombre `locale`) viven en un solo módulo y cada campo de `Config`, `NextConfig` y `persist` lleva JSDoc con `@default` y la unidad.
