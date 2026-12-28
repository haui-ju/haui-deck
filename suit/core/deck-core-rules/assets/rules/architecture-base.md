---
paths:
  - 'src/**/*.{ts,tsx}'
  - 'apps/**/src/**/*.{ts,tsx}'
  - 'packages/**/src/**/*.{ts,tsx}'
---

# Arquitectura base

Reglas de organización comunes a cualquier proyecto TypeScript: una app, un paquete publicado, un microservicio. Cada suit agrega las suyas encima (por ejemplo, un `architecture.md` de front); aquí solo vive lo que no depende de la tecnología.

## Ámbito: dónde vive cada pieza

**Regla única:** una pieza (componente, hook, lib, store, servicio, módulo) vive en el **ancestro común más bajo** de quienes la usan. Un solo consumidor: dentro de él. Dos hermanos: en la carpeta del padre. Dos ramas distintas: a nivel de proyecto. Nunca se acumula en una carpeta lejana «por si acaso».

- Una pieza **sube** cuando la usa un consumidor de otra rama, y **baja** si ya solo la usa una. No se deja arriba lo que se usa abajo.
- Una pieza con partes propias (hooks, libs, store) las lleva en su carpeta; el padre no las conoce.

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
  hooks/useThing.ts             hooks (si el paquete los trae)
  components/Provider/index.tsx
  store/                        estado propio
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
