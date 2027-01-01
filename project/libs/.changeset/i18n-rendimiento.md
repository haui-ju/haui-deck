---
'@haui-ju/i18n': patch
---

Traducción más rápida: cada texto se compila una vez (`t('hi', { name, n })` pasa de ~300 ns a ~46 ns por llamada) y `useT(ámbito)` devuelve el mismo `t` en todos los componentes mientras no cambie el idioma. La salida no cambia.
