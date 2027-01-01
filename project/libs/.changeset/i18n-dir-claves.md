---
'@haui-ju/i18n': minor
---

Idiomas de derecha a izquierda: nuevo `directionOf(locale)`, `useLocale()` y `loadI18n` devuelven `dir` (`'rtl'` o `'ltr'`) y, con `htmlLang`, `<html dir>` sigue al idioma activo junto a `lang`. Claves faltantes: `t('clave')` sigue devolviendo la clave, pero avisa una vez por clave e idioma con `console.warn` en desarrollo y llama a la nueva opción `onMissingKey(key, locale)` (también en producción). En Next el `onMissingKey` del navegador se pasa al `I18nProvider`.
