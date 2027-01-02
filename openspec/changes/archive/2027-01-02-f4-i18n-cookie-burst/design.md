## Decisiones

1. **Reutilizar `LatestNavigation`** con un parámetro de espera (por defecto 150 ms, el modo URL no cambia) en vez de un mecanismo paralelo. En modo cookie la espera es 0: el primer refresco sale al instante, así no se añade latencia ni se rompe lo que ya esperaba un refresco inmediato; el resto de la ráfaga se junta mientras está en vuelo.
2. La instancia del modo cookie es del provider (`useState`), no de módulo: en cookie el layout no se remonta, y así el estado no se filtra entre páginas ni pruebas.
3. Confirmación = cambio de la prop `locale`; si nunca cambia (el servidor devolvió el mismo idioma), el temporizador de 5 s libera la cola.
4. Sin red no se refresca (ya lo decide `createNextInstance` antes de pedir el refresco).
5. Un refresco puede terminar sin que cambie el `locale` recibido (el payload se pidió con una cookie intermedia de la ráfaga, y el `save` comparte la cola del router), así que no basta esperar el cambio de `locale`: si en 1500 ms no cambió y lo mostrado difiere del último pedido se repite el refresco, hasta 2 veces. Se descartó confirmar con `useTransition` porque con refrescos sin cambio de idioma entraría en bucle.
6. Al desmontar se cancelan temporizadores y objetivo (`stop`).
