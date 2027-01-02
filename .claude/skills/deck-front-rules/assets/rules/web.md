---
paths:
  - 'src/**/*.{ts,tsx}'
  - 'apps/**/src/**/*.{ts,tsx}'
  - 'packages/**/src/**/*.{ts,tsx}'
---

# Web (opcional)

Aplica **solo si** existe `src/web/broadcast-channel/config.ts`: el proyecto usa `@haui-ju/web/broadcast-channel` para sincronizar pestañas. La API, los casos de Next y React y los ejemplos están en `docs/usage/web/broadcast-channel.usage.md`; aquí solo lo que hay que respetar al programar. `/deck-front-web init broadcast-channel` crea los archivos del proyecto.

## Alias

`@web/*`, `@broadcast-state/*` y `@providers/*` se declaran como el resto de alias (`architecture.md`): en `tsconfig.json` (`paths`, con el `./`), en el bundler y en vitest. En **Vite** el `tsconfig.json` suele ser solution-style (solo `references`): los `paths` van en `tsconfig.app.json` y los alias del bundler en `vite.config.ts` (`resolve.alias`, p. ej. `'@web': fileURLToPath(new URL('./src/web', import.meta.url))`). `/deck-front-web init` imprime el fragmento exacto.

## Canales y config

- Los canales y namespaces se declaran en `src/web/broadcast-channel/channels.type.ts` (`declare module '@haui-ju/web/broadcast-channel'` completa `Channels` y `Namespaces`). El archivo termina siempre con `export {}`: sin él el `declare module` reemplaza los tipos de la librería.
- `config.ts` se carga una vez, antes de cualquier `subscribe` o `send`: primera línea de `src/main.tsx` (Vite) o `src/instrumentation-client.ts` (Next).
- Al cambiar la forma de los datos de un canal se **renombra el canal** (pestañas con la versión anterior siguen abiertas).

## Escuchar y enviar

- `subscribe` va dentro de un `useEffect` que devuelve el `unsubscribe`; no hay hook de escucha.
- Nada en el servidor ni en server actions: sin `window` no hace nada. Se envía en el cliente, después de que la action termina.
- Un mensaje por `set` o `send`: en un `onChange` por tecla se usa un debounce, no `set` directo.

## Estado compartido (`sharedState`)

- Un `sharedState` por canal, creado en **un solo archivo** y importado desde ahí (el segundo `initial` se ignora).
- Vive en `broadcast-state/`, no en `store/`; la vista es el nivel mínimo: `views/<feature>/broadcast-state/`, `src/broadcast-state/` (`@broadcast-state/*`) o `packages/common/src/broadcast-state/`. Ver `architecture.md`.
- El archivo exporta solo el estado (un símbolo principal por archivo): `broadcast-state/cartState.ts` exporta `cartState` y los componentes escriben con `cartState.set(valor | función)`. Una acción con lógica propia va en su propio archivo.
- `useSharedState` solo lee; se escribe con `estado.set(valor | función)`.
