## Decisiones

- **Dependencia:** `link:` al paquete del workspace, como `@haui-ju/i18n`: `@haui-ju/web` aún no está publicado, así que `/deck-core-add web` (que instala de GitHub Packages) no se puede aplicar; `plan web` sí se comprobó con `DECK_CATALOG` local.
- **Carrito:** un solo `sharedState` (`Broadcast.in('shop').sharedState('cart', { items: 0 })`) en `src/broadcast-state/cartState.ts`, porque lo usan la navegación (`components/app/CartCount`) y una vista (`CartActions`): 2 o más ámbitos, así que va al nivel del proyecto. Los textos viajan con cada pieza (`i18n-app` y el diccionario de la vista).
- **Opciones comparadas para la prueba de «recargar todas»:** (a) recargar todas las pestañas a la vez, descartada: una pestaña que aún no se cerró contesta al `ask` de la que ya cargó (carrera real, no un fallo); (b) salir todas a `about:blank` y volver a abrirlas, elegida: comprueba que el estado no se guarda.
- **bfcache:** Playwright desactiva la caché atrás/adelante, así que se prueba la vuelta real (carga de nuevo) y el evento `pageshow` con `persisted: true`.
