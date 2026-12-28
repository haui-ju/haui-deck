---
paths:
  - 'src/**/*.{ts,tsx}'
  - 'apps/**/src/**/*.{ts,tsx}'
  - 'packages/**/src/**/*.{ts,tsx}'
---

# Arquitectura base

Reglas de organización comunes a cualquier proyecto TypeScript: una app, un paquete publicado, un microservicio. Cada suit agrega las suyas encima (por ejemplo, un `architecture.md` de front); aquí solo vive lo que no depende de la tecnología.

## Estructura: cada pieza es una carpeta con lo suyo

Una **pieza** (módulo, componente, servicio, lib, endpoint) es una carpeta con un `index` que lleva su código. Lo que solo ella usa vive **dentro**, en subcarpetas con nombre fijo por tipo (cada suit define cuáles); lo que no tiene partes propias es un archivo.

```
<pieza>/
  index.ts          el código de la pieza (o su API pública si es una colección)
  lib/              funciones puras, solo de esta pieza
  <tipo>/           otras partes propias, con el nombre del tipo (las define cada suit)
  <hijas>/          piezas hijas, con esta misma estructura (recursivo)
  __test__/         pruebas de esta carpeta
  *.type.ts         tipos
```

- **Sin partes propias → archivo** (`format.ts`, `Stock.tsx`). Cuando aparece la primera parte propia (una lib, un test) pasa a **carpeta con `index`**; los imports no cambian.
- **Recursivo:** una pieza hija es otra pieza, con las mismas carpetas. No hay una estructura distinta por profundidad.
- **El nombre de la carpeta dice el tipo**, no el tema: `lib/`, `__test__/`; un tema se agrupa dentro de la pieza que lo posee.

## Ámbitos: dónde vive cada pieza

**Regla única:** una pieza vive en el **ancestro común más bajo** de quienes la usan. Un solo consumidor: dentro de él. Dos hermanos: en la carpeta del padre. Dos ramas distintas: a nivel de proyecto. Nunca se acumula en una carpeta lejana «por si acaso».

| Ámbito (de menor a mayor) | Dónde vive | Quién la usa |
| --- | --- | --- |
| Pieza | dentro de su carpeta (`<pieza>/lib/`) | solo esa pieza |
| Grupo de piezas hermanas | en la carpeta del padre común (`<padre>/lib/`, `<padre>/common/`) | 2+ hijas del mismo padre |
| Feature o dominio | la carpeta de la feature, con su propia estructura | todas las piezas de esa feature |
| Proyecto | raíz de `src/` (`src/lib/` y las demás carpetas de tipo) | 2+ features distintas |
| Monorepo | un paquete en `packages/<nombre>` | 2+ apps |

- Una pieza **sube** de ámbito en cuanto la usa un consumidor de otra rama, y **baja** si ya solo la usa una. No se deja arriba lo que se usa abajo, ni abajo lo que se usa arriba.
- Subir es mover la carpeta (y actualizar imports); su contenido no cambia, porque ya era una pieza completa.
- Una pieza con partes propias las lleva en su carpeta; el padre no las conoce.

## Capas

Una capa baja nunca importa de una alta. Una `lib` es la capa más baja: solo importa de otras `lib` y de paquetes. Nadie importa por ruta relativa de otro paquete, y una `lib` se importa por su `index`, nunca un archivo interno.

## El `index` lleva el código

`index.ts` de una lib es su clase o su función; `index.tsx` de un componente es el componente. Solo hay `index` que reexporta (barrel) en tres casos:

- La API pública de una carpeta con varias piezas que se consumen desde fuera (por ejemplo una carpeta de API pública del proyecto).
- Una colección de piezas independientes (validadores, interceptores): un archivo por pieza con su nombre, y el `index` las reexporta.
- El `src/index.ts` de un paquete publicado: su API pública, sin lógica.

## Tamaño de carpeta

Aviso a los 10 elementos directos y fallo a los 20 (archivos y carpetas de código; no cuentan `index`, tests, `*.type.ts`, `*.keys.ts` ni las carpetas de API pública). Pasarse es la señal de que hay piezas de ámbitos distintos mezcladas: se mueven a su ámbito, o se agrupan por tema si son del mismo tipo. Un proyecto grande crece en profundidad, no en anchura.

## Pruebas

Los tests viven **junto al código, en un `__test__/` por carpeta** (la de la lib, el hook, el endpoint), no un `.test` por archivo ni un solo archivo de pruebas para todo un paquete. Se importan con el alias del ámbito o con `../` hacia el código que prueban dentro de su misma carpeta.

## Un paquete publicado

Un paquete sigue las mismas reglas que una app, con estas formas:

```
packages/<nombre>/src/
  index.ts                      API pública: solo reexporta (sin lógica)
  lib/
    isRetryable/
      index.ts                  una lib por carpeta: el index lleva el código
      __test__/isRetryable.test.ts
  <tipo>/                       otras carpetas de tipo que defina la suit
  interceptors/                 colección de piezas independientes
    createAuth.ts               un archivo por pieza
    index.ts                    barrel de la colección
    __test__/
  react/index.ts                entrada de subruta (`@scope/pkg/react`): una carpeta por entrada
  next/index.ts
  types/api.type.ts             tipos compartidos del paquete: `*.type.ts`
```

- Las entradas de subruta son **carpetas con `index.ts`** (`src/react/`, `src/next/`), declaradas en `exports` del `package.json`.
- Los adaptadores por framework son subrutas del mismo paquete, no paquetes ni carpetas aparte: el paquete se organiza por capacidad.
- Nada nuevo se expone solo por el barrel raíz: lo que otros importan está en `exports`.
