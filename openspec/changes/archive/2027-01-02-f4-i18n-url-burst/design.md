## Decisiones

Opciones para que la última elección gane en el modo URL:

1. **Solo antirrebote (debounce)** de `router.replace`: no garantiza nada si la navegación tarda más que el intervalo.
2. **Navegar de una en una y coalescer, con una espera corta de 150 ms** (elegida): las elecciones seguidas se juntan en una navegación; mientras una navegación está en vuelo las siguientes solo actualizan el objetivo; al confirmarse se navega una vez al último. Coste: 150 ms de latencia al cambiar de idioma en modo URL; beneficio: una ráfaga (incluidos los clics que React reproduce al hidratar) no produce navegaciones intermedias visibles.

Detalles:

- La confirmación es el cambio de la prop `locale` del provider (viene de la URL por el layout).
- El estado es de módulo y no del componente porque el layout `[lang]` se remonta al cambiar el idioma y el provider nuevo debe conocer la navegación en vuelo y el objetivo pendiente.
- Pedir el idioma que la página ya muestra sin navegación en vuelo no hace nada (no habría confirmación y bloquearía la cola).
- Un temporizador de 5 s libera la cola si una navegación nunca se confirma (no bloquear para siempre).
- El `save` sigue por la cola de guardados: gana el último y el mismo guardado no se repite.

Decidido por el coordinador (2027-01-02).
