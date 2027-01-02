---
'@haui-ju/i18n': major
---

i18n 3.0.0: la sincronía entre pestañas pasa a la opción `broadcast` (la clase `Broadcast` de `@haui-ju/web/broadcast-channel`, sin dependencia): avisa el idioma a las otras pestañas y una pestaña nueva se lo pregunta con `ask`. Cambio incompatible: se quita el `BroadcastChannel` interno (`haui-i18n:<nombre>`); sin `broadcast` cada pestaña va por su cuenta. Con el idioma en la URL sigue sin haber sincronía.
