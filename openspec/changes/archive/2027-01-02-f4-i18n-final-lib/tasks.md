## 1. Especificación

- [x] 1.1 Deltas (MODIFIED completos con todos sus escenarios; ADDED para lo nuevo)

## 2. Implementación y pruebas

- [x] 2.1 Cambio optimista, carga tardía aplicada, carga vencida no reutilizada
- [x] 2.2 Pendiente por la cola y aviso por el canal
- [x] 2.3 Next: contador, orden, normalización, revisión al hidratar, efecto estable
- [x] 2.4 `t.rich` seguro; `ready()` en paralelo
- [x] 2.5 Proxy (mayúsculas, metadatos) y `localePath`
- [x] 2.6 `dispose()`, validaciones, tipos, consola, tope de `MissingKey`, peers

- [x] 2.7 Un solo `save` por elección (cola con deduplicación), `clearPending()` en instancia y `useLocale()`, cookie sin actualizar en un 404 con el idioma en la URL

## 3. Cierre

- [x] 3.1 Changeset, `pnpm -C project/libs check`, `openspec validate f4-i18n-final-lib`
