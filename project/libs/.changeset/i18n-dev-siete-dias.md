---
'@haui-ju/i18n': major
---

Nueva opción `dev?: boolean` en `createI18n` y `loadI18n` (por defecto `false`, producción). Con `dev: true` una cookie `sameSite: 'none'` se escribe `SameSite=Lax` sin `Secure` (funciona en http) y las claves que faltan avisan con `console.warn`; con `dev: false` se escribe `SameSite=None; Secure` y no hay avisos por consola (`onMissingKey` se sigue llamando). Reemplaza la detección por `NODE_ENV`: quien esperaba el aviso en desarrollo debe pasar `dev: true`.

La cookie del idioma dura 7 días por defecto (antes un año): `DEFAULT_MAX_AGE` es `604_800_000`.
