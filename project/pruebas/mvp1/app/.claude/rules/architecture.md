---
paths:
  - 'src/**/*.{ts,tsx}'
  - 'apps/**/src/**/*.{ts,tsx}'
  - 'packages/**/src/**/*.{ts,tsx}'
---

# Arquitectura del frontend

## Layout

Proyecto de una app:

```
src/
  views/<feature>/     pantallas
  core/                reflejo del backend (services, queries, tipos, mappers)
  components/          genéricos: reciben props, no conocen stores ni core
  lib/<nombre>/        cajas negras (clases estáticas)
  store/               estado global
```

Monorepo: la misma separación repartida en `apps/*` (views) y `packages/{common,ui,styles}` (`core`+`lib`+`store` en `common`, `components` en `ui`). Subpaths en `exports`; nada nuevo solo en el barrel raíz.

### Quién importa de quién

| Capa | Puede importar de |
| --- | --- |
| `lib` | `lib` y paquetes |
| `components` | `components`, `lib` |
| `store` | `store`, `lib` |
| `core` | `core`, `lib`, `store` |
| `views` | todo lo anterior y su propia carpeta |

Nadie importa por ruta relativa de otro paquete. Una `lib` se importa por su `index`, nunca un archivo interno.

## `core/` — espejo del backend

Una carpeta por endpoint bajo `core/<recurso>/<versión>/<acción>.<método>/`. El detalle (estructura, service, query, mapper, keys) está en `core.md`; se carga al editar `core/`.

## `views/<feature>/`

```
views/<feature>/
  index.tsx          solo compone secciones de primer nivel
  DOMAIN.md          opcional: negocio, flujo de datos, decisiones
  dictionary.ts      etiquetas/iconos de enums
  hooks/ store/ types/ utils/
  components/
    Header<View>/ MainContent<View>/ Dialogs<View>/ common/
```

| Pregunta | Sí → |
| --- | --- |
| ¿Sale en el `index.tsx` de la vista? | Solo secciones de primer nivel (`Header*`, `MainContent*`, `Dialogs*` si hay modales) |
| ¿Carpeta con `index.tsx`? | Unidad de UI distinta (sidebar, panel, modal, sección de tabla) |
| ¿`blocks/Foo.tsx`? | Usado ≥2 veces en el mismo padre, o el `index` del padre es demasiado largo |
| ¿`hooks/` `utils/` en un nivel? | El mismo archivo lo importan ≥2 ramas bajo ese nivel |
| ¿`components/common/Name`? | Pasa la prueba de caja negra |
| Ayuda de un solo uso | Se queda en el único archivo que la usa |

Si existe `DOMAIN.md` de la vista, se lee completo antes de planear o cambiar algo, y no se deshace una decisión registrada ahí sin avisar.

### Prueba de caja negra (`common/`)

Se promueve a `common/` solo si: no usa store, hooks ni queries de la vista (solo props y callbacks); no tiene copy fijo de pantalla; su alcance es atómico. Si usa store o queries de la vista es un componente dependiente, aunque use hooks globales.

## Componentes

```tsx
interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
}

const MyButton: FC<Props> = ({ loading, ...props }) => { … };

export default MyButton;
```

- `FC<Props>` + `export default`, un componente por archivo. Sin props: `FC`.
- Si envuelve una etiqueta nativa, extiende su `*HTMLAttributes` en vez de redefinir props. `forwardRef` solo cuando se necesita un ref.
- Un componente compuesto expone sus piezas como estáticos (`Card.Header`) desde su carpeta.
