---
'@haui-ju/i18n': minor
---

Más robusto y seguro: una cookie del idioma mal codificada ya no rompe `ready()` (se ignora); la cookie lleva `Secure` cuando la página va por https; los `save` de `setLocale` se encadenan y gana el último; el idioma de `resolve`, de la cookie y del storage se normaliza (`pt-BR` → `pt`, `EN` → `en`) en React y Next; en Next, `Accept-Language` ignora `q=0` y valores no numéricos y tolera espacios (`es; q=0.5`).
