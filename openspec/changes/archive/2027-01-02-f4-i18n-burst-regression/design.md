## Decisiones

- **Diagnóstico:** (a) desfase de `lang`, descartada: texto y `lang` cambian en la misma mutación; (b) F4.86 (`wanted` sin caducar, `alive()` con la cola): descartada, el mismo patrón `en -> es -> en` aparece con las fuentes de `de533d4~1`; (c) refresco intermedio, elegida: el refresco 2 sale al llegar la 4.ª elección (cookie `es`) justo después de pintarse el primero.
- **Arreglo:** (a) subir el retraso de `LatestNavigation` del modo cookie, descartada: retrasa también el clic aislado; (b) antirrebote con borde inicial: la primera elección sale enseguida y una pegada (< 100 ms) a la anterior espera 100 ms de calma desde la última, elegida. La persecución al confirmarse usa la misma calma.
- **Conservado:** no se toca `NextSync` (`wanted`, `target`, `alive`), así que las garantías de F4.86 siguen.
