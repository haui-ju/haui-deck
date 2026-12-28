---
paths:
  - 'src/**/*.{ts,tsx}'
  - 'apps/**/src/**/*.{ts,tsx}'
  - 'packages/**/src/**/*.{ts,tsx}'
---

# Estado y datos

| Necesidad | Herramienta |
| --- | --- |
| Datos del servidor | React Query, siempre; vive en `core/` |
| Estado compartido entre componentes (vista o global) | zustand (`create`); `persist` si debe sobrevivir |
| Colecciones grandes o actualizaciones profundas frecuentes | zustand + `immer` |
| Estado local de un componente | `useState` |

- Un store vanilla (`createStore`) vive dentro de una lib cuando la lib crea un store por instancia (`createI18n`): no es un hook global y no se importa desde fuera de la lib.
- Un store por archivo, con el nombre de su hook (`store/useUsersViewStore.ts`), sin slices y sin Context para estado de negocio. El store guarda estado y solo las acciones que únicamente lo asignan; lo que mueve más de un store es una función aparte.
- **Lectura al nivel más bajo:** cada componente lee del store con `useStore(selector)` estrecho; no se pasan valores del store por props a través de padres.
- **Reset al desmontar (hard):** todo store que no es global (de vista, componente o bloque; el ámbito sigue la regla de `architecture.md`) expone `reset()` que restaura los valores iniciales (compartiendo `getInitialData()` con la creación) y el hook de orquestación lo llama en el cleanup de un `useEffect`, desde el componente dueño del store (en una vista, desde una sección de primer nivel, nunca desde el `index.tsx` de la vista). No aplica a stores globales (usuario, tema, sidebar).
- **Query → store:** si los datos de una query los usan varios hijos, un hook `use<Feature>View` llamado una vez desde una sección escribe el resultado ya mapeado en el store; los hijos leen con selectores estrechos.
- **Una mutación no se dispara dos veces.** `isPending` llega al componente después del segundo clic de un doble clic rápido, así que no basta con deshabilitar el botón: el handler lleva un bloqueo con `useRef` que se libera en `onSettled`.

```tsx
const locked = useRef(false);

const submit = () => {
  if (locked.current) return;
  locked.current = true;
  createUser.mutate(body, { onSettled: () => (locked.current = false) });
};
```

- **`QueryClient` de `@haui-ju/query`** (`createQueryClient`): reintenta solo en el navegador (máximo 5, solo errores reintentables) y nunca en el servidor ni en mutaciones; la vista lee la fase con `useQueryFeedback`.
- **Precarga en el servidor (Next):** `await getQueryClient().query(options).catch(noop)` con las mismas `options` que usa el hook, y `HydrationBoundary` con `dehydrate`. `query` sin `.catch(noop)` lanza el error (para datos sin los que la página no tiene sentido). `prefetchQuery`, `fetchQuery` y `ensureQueryData` están deprecados: no se usan.
- Acceso HTTP solo desde los `service.ts` de `core/`; las vistas nunca llaman a `axios`/`fetch`.
