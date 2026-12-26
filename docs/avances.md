# Avances: los estándares que existen hoy

Documento de lectura (2026-12-25). Para cada estándar: qué es, cómo se ve en código, cómo se importa o se usa, su estructura de carpetas, qué archivos viajan al proyecto y desde dónde, y qué skill y qué documentos lo definen.

- Los bloques de código y de carpetas son **copia exacta de archivos reales** (cada uno lleva su ruta en un comentario HTML). `pnpm test` falla si se desfasan de la fuente.
- Si algo está mal, dímelo: cambio la **fuente** (la regla, la plantilla o la skill) y este documento se ajusta; no se edita aquí a mano lo que sale de un archivo.
- El código de ejemplo sale de la app de prueba [`project/usage/react-app`](../project/usage/react-app), que usa el deck instalado de verdad.

**Índice:** [0 Cómo viaja el código](#0-cómo-viaja-el-código-a-un-proyecto) · [1 Arranque](#1-arranque-y-lectura-del-proyecto) · [2 Estructura](#2-estructura-de-carpetas) · [3 Componentes](#3-componentes-tipos-ámbito-y-bloques) · [4 Imports](#4-imports-y-alias) · [5 Calidad de código](#5-calidad-de-código) · [6 Estado y datos](#6-estado-y-datos) · [7 Endpoints y core](#7-endpoints-y-core) · [8 Cumplimiento automático](#8-pruebas-y-cumplimiento-automático) · [9 i18n](#9-i18n) · [10 Git](#10-commits-y-git) · [11 Sin construir](#11-lo-que-todavía-no-existe) · [12 Catálogo de librerías](#12-catálogo-de-librerías-y-cómo-se-mueven)

---

## 0. Cómo viaja el código a un proyecto

Hay **dos caminos**:

1. **Reglas, configuración y hooks** viajan con la skill que los instala (`assets/` de la skill): `deck-front-rules`, `deck-front-tooling`, `deck-core-init`, `deck-front-endpoint-index`.
2. **Librerías con código** (la lib `Api`, `arrow`, el i18n, mañana los validadores) viven en un **mini repo real** `project/libs/` (con su `package.json`, tipos, lint y pruebas que corren ahí) y un manifiesto `catalog/<nombre>.json` y las mueve una sola skill, [`/deck-core-add`](../suit/core/deck-core-add/SKILL.md): lee el manifiesto `lib.json`, propone las dependencias que faltan, espera tu aprobación, instala y copia. Los archivos se traen de GitHub al momento, así que **no se copian a `.claude/skills/`** de cada proyecto (sección 12).

| Estándar | Origen en el deck | Destino en el proyecto | Lo copia | Dependencias |
| --- | --- | --- | --- | --- |
| Reglas | `suit/front/deck-front-rules/assets/rules/*.md` | `.claude/rules/` | `apply-rules.mjs` (hash: no pisa ediciones) | ninguna |
| Lectura + hook `domain-first` | `suit/core/deck-core-init/assets/` | `.claude/rules/reading.md`, `.claude/hooks/` y `settings.json` | `install-reading.mjs` | ninguna |
| Hook `refresh-index` | `suit/front/deck-front-endpoint-index/assets/hooks/` | `.claude/hooks/haui-refresh-index.mjs` | `install-hook.mjs` | ninguna |
| Tooling | `suit/front/deck-front-tooling/assets/files/` | `.oxlintrc.json`, `.prettierrc`, `.prettierignore`, `tests/architecture/` | `apply-tooling.mjs` (hash) | informa `missing`: oxlint, prettier, vitest, oxc-parser, typescript, @types/node |
| **Lib `Api`** | `project/libs/` (`src/lib/api`) | `src/lib/api/` | `/deck-core-add api` | ninguna (usa `fetch`) |
| **Lib `Arrow`** (paquete) | `project/libs/packages/arrow/` | `node_modules/@haui-ju/arrow` (no se copia) | `/deck-core-add arrow` | instala `@haui-ju/arrow` con versión exacta y su `.npmrc`; apache-arrow viene con el paquete |
| **i18n** (lib, hook, tests) | `project/libs/` (`src/lib/i18n`, `src/hooks`) | `src/lib/i18n/`, `src/hooks/`, `tests/architecture/` | `/deck-core-add i18n` | zustand, react, react-dom: **propone e instala con tu aprobación** |

Lo que sigue sin migrar al catálogo: las configuraciones y tests de `deck-front-tooling` y las plantillas de `core` (se generan por endpoint). Se puede hacer si lo ves útil.

---

## 1. Arranque y lectura del proyecto

**Qué es.** El archivo de configuración del deck y las reglas para que Claude lea bien el proyecto: leer `DOMAIN.md` antes de editar una carpeta que lo tenga, y no abrir los índices generados.

**Configuración real de la app de ejemplo** (YAML: `deck-core-init` escribe `design`, `product` y `paths` —detectados, con `approved: false` hasta que los apruebas—; las claves `libs` y `catalog` las agregan las suits que las usan y se conservan):

<!-- src: project/usage/react-app/.haui-deck/config.yaml -->
```yaml
# Config de haui-deck. La mantiene /deck-core-init; puedes editarla a mano.
version: 1
design: null
product: null
# Dónde se guarda cada cosa. /deck-core-init las detectó: revísalas y cambia approved a true
# (o ejecuta /deck-core-init approve). Mientras sea false, las skills que escriben archivos se niegan.
paths:
  approved: true
  src: src
  core: src/core
  lib: src/lib
  hooks: src/hooks
  components: src/components
  views: src/views
  store: src/store
  endpointDocs: docs/endpoints
libs:
  i18n:
    locales:
      - es
      - en
    main: es
    detect: true
    htmlLang: true
```

**Rutas aprobadas.** `/deck-core-init` mira las carpetas del proyecto (`src/lib` o `src/libs`, `src/views` o `src/pages`…) y escribe `paths` con `approved: false`. Mientras no lo apruebes —editando `approved: true` a mano o con `/deck-core-init approve`—, las skills que escriben archivos (`/deck-core-add`, `/deck-front-i18n index|install|apply`, `/deck-front-endpoint-doc`, `/deck-front-endpoint-index`) se niegan y te muestran las rutas. Si cambias una ruta, `/deck-core-add` copia ahí. Flujo:

1. `/deck-core-init` → `paths.approved: false` y las rutas detectadas.
2. `/deck-core-add arrow` → se niega: «las rutas aún no están aprobadas (src: src, lib: src/lib, …)».
3. Corriges lo que haga falta y apruebas.
4. `/deck-core-add arrow` copia a `paths.lib`.

El archivo es YAML con un lector mínimo propio (`haui-config.mjs`, sin dependencias, una copia idéntica en cada skill que lo usa); `init` no pisa tus comentarios si nada cambia.

| Qué viaja | De dónde | A dónde |
| --- | --- | --- |
| `reading.md` (regla) | [`reading.md`](../suit/core/deck-core-init/assets/rules/reading.md) | `.claude/rules/reading.md` |
| Hook `domain-first` | [`domain-first.mjs`](../suit/core/deck-core-init/assets/hooks/domain-first.mjs) | `.claude/hooks/haui-domain-first.mjs`, registrado en `settings.json` con un comando que no falla si falta el archivo |

- **Skill:** [`deck-core-init`](../suit/core/deck-core-init/SKILL.md) (`/deck-core-init`)
- **Definido en:** [`reading.md`](../suit/core/deck-core-init/assets/rules/reading.md) · [`endpoint-trace.md`](../suit/front/deck-front-rules/assets/rules/endpoint-trace.md)

---

## 2. Estructura de carpetas

**Qué es.** Un proyecto se organiza en `views`, `core`, `components`, `hooks`, `lib` y `store`, con una regla única de ámbito: cada pieza vive en el ancestro común más bajo de quienes la usan. El árbol anotado de referencia está en [`architecture.md` § Estructura de ejemplo](../suit/front/deck-front-rules/assets/rules/architecture.md#estructura-de-ejemplo); este es el árbol **real** de la app de ejemplo:

<!-- tree: project/usage/react-app/src -->
```
src/
├── components/
│   ├── app/
│   └── Button/
│       └── index.tsx
├── core/
│   ├── roles/
│   │   └── v2/
│   │       ├── detail.get/
│   │       │   ├── __test__/
│   │       │   │   └── mapRoleDetail.test.ts
│   │       │   ├── detail.type.ts
│   │       │   ├── getRoleDetail.ts
│   │       │   ├── mapRoleDetail.ts
│   │       │   └── useGetRoleDetail.ts
│   │       ├── index.ts
│   │       └── roles.keys.ts
│   └── users/
│       └── v2/
│           ├── create.post/
│           │   ├── create.type.ts
│           │   ├── createUser.ts
│           │   └── useCreateUser.ts
│           ├── detail.get/
│           │   ├── __test__/
│           │   │   └── mapUserDetail.test.ts
│           │   ├── detail.type.ts
│           │   ├── getUserDetail.ts
│           │   ├── mapUserDetail.ts
│           │   └── useGetUserDetail.ts
│           ├── list.get/
│           │   ├── __test__/
│           │   │   └── mapUsersList.test.ts
│           │   ├── getUsersList.ts
│           │   ├── list.type.ts
│           │   ├── mapUsersList.ts
│           │   └── useGetUsersList.ts
│           ├── remove.delete/
│           │   ├── removeUser.ts
│           │   └── useRemoveUser.ts
│           ├── update.put/
│           │   ├── update.type.ts
│           │   ├── updateUser.ts
│           │   └── useUpdateUser.ts
│           ├── index.ts
│           └── users.keys.ts
├── hooks/
│   ├── __test__/
│   │   └── useT.test.ts
│   └── useT.ts
├── i18n/
│   ├── en.locale.ts
│   ├── es.locale.ts
│   └── index.ts
├── lib/
│   ├── api/
│   │   ├── __test__/
│   │   │   └── Api.test.ts
│   │   └── index.ts
│   └── i18n/
│       ├── __test__/
│       │   └── I18n.test.ts
│       ├── i18n.type.ts
│       ├── index.ts
│       └── locales.ts
├── store/
├── views/
│   └── users/
│       ├── components/
│       │   ├── HeaderUsers/
│       │   │   ├── blocks/
│       │   │   │   └── NameField.tsx
│       │   │   └── index.tsx
│       │   └── MainContentUsers/
│       │       ├── hooks/
│       │       │   └── useUsersView.ts
│       │       ├── store/
│       │       │   └── useUsersViewStore.ts
│       │       └── index.tsx
│       ├── i18n/
│       │   ├── en.locale.ts
│       │   ├── es.locale.ts
│       │   └── index.ts
│       ├── DOMAIN.md
│       └── index.tsx
├── App.tsx
└── main.tsx
```

- **Quién importa de quién** (capas): `lib` solo de `lib`; `hooks` de `hooks`, `lib` y `store`; `components` de `components`, `hooks` y `lib`; `components/app` además de `store` y `core`; `store` de `store` y `lib`; `core` de `core`, `lib` y `store`; `views` de todo.
- **Máximo por carpeta:** aviso a 10 elementos, fallo a 20 (`core/` exento). Las vistas anidan hasta 4 niveles.
- **Skill:** [`deck-front-rules`](../suit/front/deck-front-rules/SKILL.md) instala la regla; [`deck-front-tooling`](../suit/front/deck-front-tooling/SKILL.md) la hace cumplir.
- **Definido en:** [`architecture.md`](../suit/front/deck-front-rules/assets/rules/architecture.md)
- **Se comprueba con:** `layers`, `folder-size`, `views-nesting`, `scope-placement`, `block-rules`, `app-components` (sección 8).

---

## 3. Componentes: tipos, ámbito y bloques

**Qué es.** Todo componente es una caja negra (props de entrada; pinta o devuelve por callbacks). Cinco tipos según dónde se usan: genérico, de app, común, de vista y de sección. Un componente es una carpeta con `index.tsx` y, si hace falta, `components/`, `blocks/`, `hooks/`, `lib/` y `store/`. El **bloque** es la unidad mínima: no tiene componentes ni bloques dentro.

**Un componente de sección** (usa su hook, el diccionario de su vista y un bloque):

<!-- src: project/usage/react-app/src/views/users/components/HeaderUsers/index.tsx -->
```tsx
import { useRef, useState } from 'react';
import type { FC } from 'react';
import Button from '@components/Button';
import { useT } from '@hooks/useT';
import { useCreateUser } from '@core/users/v2';
import NameField from './blocks/NameField';
import { i18n } from '@views/users/i18n';

/**
 * Cabecera de usuarios con el formulario para crear uno.
 */
const HeaderUsers: FC = () => {
  const t = useT(i18n);
  const [name, setName] = useState('');
  const createUser = useCreateUser();
  const locked = useRef(false);

  const submit = () => {
    if (locked.current) return;
    locked.current = true;
    createUser.mutate(
      { nombre: name },
      {
        onSuccess: () => setName(''),
        onSettled: () => {
          locked.current = false;
        },
      }
    );
  };

  return (
    <header>
      <h1>{t('header.title')}</h1>
      <NameField label={t('header.name')} value={name} onChange={setName} />
      <Button loading={createUser.isPending} disabled={!name} onClick={submit}>
        {t('header.create')}
      </Button>
      {createUser.isError && <p role="alert">{t('header.createError')}</p>}
    </header>
  );
};

export default HeaderUsers;
```

**Un bloque** (archivo simple; solo su componente lo usa):

<!-- src: project/usage/react-app/src/views/users/components/HeaderUsers/blocks/NameField.tsx -->
```tsx
import type { FC } from 'react';

interface Props {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

/**
 * Campo de texto del nombre del usuario nuevo.
 *
 * @param label - `string`. Etiqueta accesible del campo.
 * @param value - `string`. Texto actual.
 * @param onChange - `(value: string) => void`. Se llama con cada cambio.
 */
const NameField: FC<Props> = ({ label, value, onChange }) => (
  <input aria-label={label} value={value} onChange={event => onChange(event.target.value)} />
);

export default NameField;
```

**Un componente genérico** (solo props, sin texto propio):

<!-- src: project/usage/react-app/src/components/Button/index.tsx -->
```tsx
import type { ButtonHTMLAttributes, FC } from 'react';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  loading?: boolean;
}

/**
 * Botón genérico.
 *
 * @param loading - `boolean`. Si es true, deshabilita el botón y lo marca como ocupado (`aria-busy`).
 */
const Button: FC<Props> = ({ loading, disabled, children, ...props }) => (
  <button type="button" disabled={disabled || loading} aria-busy={loading} {...props}>
    {children}
  </button>
);

export default Button;
```

**Estructura real de una vista:**

<!-- tree: project/usage/react-app/src/views/users -->
```
users/
├── components/
│   ├── HeaderUsers/
│   │   ├── blocks/
│   │   │   └── NameField.tsx
│   │   └── index.tsx
│   └── MainContentUsers/
│       ├── hooks/
│       │   └── useUsersView.ts
│       ├── store/
│       │   └── useUsersViewStore.ts
│       └── index.tsx
├── i18n/
│   ├── en.locale.ts
│   ├── es.locale.ts
│   └── index.ts
├── DOMAIN.md
└── index.tsx
```

| Tipo | Dónde vive | Se importa así |
| --- | --- | --- |
| Genérico | `components/<Nombre>/` | `import Button from '@components/Button'` |
| De app | `components/app/<Nombre>/` | `import Card from '@components/app/Card'` |
| Común | `views/…/components/common/<Nombre>/` | `import Price from '@views/products/components/common/Price'` |
| De vista / de sección | dentro de la vista | `./blocks/NameField` (mismo componente) o `@views/<vista>/…` |

- **Skill:** [`deck-front-rules`](../suit/front/deck-front-rules/SKILL.md) · **Definido en:** [`architecture.md`](../suit/front/deck-front-rules/assets/rules/architecture.md) (§ Tipos de componente, § Ámbito, § Componentes)

---

## 4. Imports y alias

**Qué es.** `./` solo dentro de la carpeta del componente; al cruzar ámbitos, uno de 6 alias fijos (`@core`, `@store`, `@lib`, `@hooks`, `@components`, `@views`). Nunca `../`.

**Se define en tres lugares** (los tres deben coincidir; `deck-front-tooling` avisa si falta alguno en `tsconfig`):

<!-- src: project/usage/react-app/tsconfig.json -->
```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": true,
    "skipLibCheck": true,
    "noEmit": true,
    "types": ["vite/client", "node"],
    "paths": {
      "@core/*": ["./src/core/*"],
      "@store/*": ["./src/store/*"],
      "@lib/*": ["./src/lib/*"],
      "@hooks/*": ["./src/hooks/*"],
      "@components/*": ["./src/components/*"],
      "@views/*": ["./src/views/*"]
    }
  },
  "include": ["src", "tests", "e2e"]
}
```

<!-- src: project/usage/react-app/vite.config.ts -->
```ts
import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

const ALIASES = ['core', 'store', 'lib', 'hooks', 'components', 'views'];

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: Object.fromEntries(ALIASES.map(name => [`@${name}`, path.resolve(__dirname, 'src', name)])),
  },
  test: { include: ['src/**/*.test.{ts,tsx}', 'tests/**/*.test.{ts,tsx}'] },
});
```

**Así se ve en un archivo** (cruza ámbitos con alias; usa `./` para lo de su carpeta):

<!-- src: project/usage/react-app/src/views/users/components/MainContentUsers/index.tsx -->
```tsx
import type { FC } from 'react';
import Button from '@components/Button';
import { useGetUsersList, useRemoveUser } from '@core/users/v2';
import { useT } from '@hooks/useT';
import { useUsersView } from './hooks/useUsersView';
import { i18n } from '@views/users/i18n';
import { useUsersViewStore } from './store/useUsersViewStore';

const PAGE_SIZE = 2;

/**
 * Lista paginada de usuarios con acción de eliminar.
 */
const MainContentUsers: FC = () => {
  useUsersView();
  const t = useT(i18n);
  const page = useUsersViewStore(state => state.page);
  const setPage = useUsersViewStore(state => state.setPage);
  const { data, isPending, isError } = useGetUsersList({ pnum: page, size: PAGE_SIZE });
  const removeUser = useRemoveUser();

  if (isPending) return <p>{t('list.loading')}</p>;
  if (isError) return <p role="alert">{t('list.loadError')}</p>;

  const lastPage = Math.ceil(data.total / PAGE_SIZE);

  return (
    <main>
      <p data-testid="total">{t('list.total', data.total)}</p>
      <p data-testid="shown">
        {t.rich(
          'list.shown',
          { count: data.items.length, total: data.total },
          { count: value => <strong>{value}</strong>, total: value => <strong>{value}</strong> }
        )}
      </p>
      <ul>
        {data.items.map(user => (
          <li key={user.id} data-testid="user-row">
            <span>{user.name}</span>
            {!user.active && <em>{t('list.inactive')}</em>}
            <Button loading={removeUser.isPending} onClick={() => removeUser.mutate(user.id)}>
              {t('list.remove', { name: user.name })}
            </Button>
          </li>
        ))}
      </ul>
      <Button disabled={page <= 1} onClick={() => setPage(page - 1)}>
        {t('list.previous')}
      </Button>
      <span data-testid="page">{t('list.page', { page, last: lastPage })}</span>
      <Button disabled={page >= lastPage} onClick={() => setPage(page + 1)}>
        {t('list.next')}
      </Button>
    </main>
  );
};

export default MainContentUsers;
```

- **Skill:** [`deck-front-tooling`](../suit/front/deck-front-tooling/SKILL.md) (avisa los alias que faltan) · **Definido en:** [`architecture.md` § Imports](../suit/front/deck-front-rules/assets/rules/architecture.md#imports)
- **Se comprueba con:** `import-style` (prohíbe `../`) y `layers` (resuelve los alias).

---

## 5. Calidad de código

**Qué es.** Sin comentarios (salvo `// TODO:` y directivas), JSDoc en español en la API pública, sin ternarios, un símbolo principal por archivo y el archivo se llama como su símbolo, libs como clases estáticas, Zod solo en entradas, nombres en inglés y textos en español.

**Un service** (un símbolo, JSDoc en español, early return, sin comentarios):

<!-- src: project/usage/react-app/src/core/users/v2/list.get/getUsersList.ts -->
```ts
import { Api } from '@lib/api';
import mapUsersList from './mapUsersList';
import type { UsersListInput, UsersListMapped, UsersListOutput } from './list.type';

/**
 * Lista usuarios paginados.
 *
 * @param params - `UsersListInput`. Paginación (`pnum` desde 1, `size`).
 */
export const getUsersList = async (params: UsersListInput): Promise<UsersListMapped> => {
  const data = await Api.get<UsersListOutput>('/v2/users/list', { params });
  return mapUsersList(data);
};
```

**Un mapper** (el archivo se llama `mapUsersList` como su símbolo):

<!-- src: project/usage/react-app/src/core/users/v2/list.get/mapUsersList.ts -->
```ts
import type { UsersListMapped, UsersListOutput } from './list.type';

const mapUsersList = (output: UsersListOutput): UsersListMapped => ({
  items: output.data.map(({ usuarioId, nombre, email, estado }) => ({
    id: usuarioId,
    name: nombre,
    email,
    active: estado === 'activo',
  })),
  total: output.totalCount,
});

export default mapUsersList;
```

- **Skill:** [`deck-front-rules`](../suit/front/deck-front-rules/SKILL.md) instala; [`deck-front-tooling`](../suit/front/deck-front-tooling/SKILL.md) hace cumplir.
- **Definido en:** [`code-quality.md`](../suit/front/deck-front-rules/assets/rules/code-quality.md)
- **Se comprueba con:** `oxlint` (ternarios, `console`, `any`, profundidad, ciclos), `no-comments`, `one-main-symbol`, `exports-have-consumer` y `prettier`.

---

## 6. Estado y datos

**Qué es.** zustand (`create`, un store por archivo, sin slices) para estado compartido; React Query para datos del servidor (siempre en `core`); lectura al nivel más bajo; reset al desmontar para todo store que no es global; bloqueo contra doble envío; `QueryClient` con `retry: 1`.

**Un store de sección** (con `reset`):

<!-- src: project/usage/react-app/src/views/users/components/MainContentUsers/store/useUsersViewStore.ts -->
```ts
import { create } from 'zustand';

const getInitialData = () => ({ page: 1 });

interface UsersViewState {
  page: number;
  setPage: (page: number) => void;
  reset: () => void;
}

export const useUsersViewStore = create<UsersViewState>(set => ({
  ...getInitialData(),
  setPage: page => set({ page }),
  reset: () => set(getInitialData()),
}));
```

**El hook que lo reinicia al desmontar:**

<!-- src: project/usage/react-app/src/views/users/components/MainContentUsers/hooks/useUsersView.ts -->
```ts
import { useEffect } from 'react';
import { useUsersViewStore } from '@views/users/components/MainContentUsers/store/useUsersViewStore';

/**
 * Orquesta la vista de usuarios: reinicia su store al desmontar.
 */
export const useUsersView = () => {
  const reset = useUsersViewStore(state => state.reset);

  useEffect(() => () => reset(), [reset]);
};
```

**La entrada de la app** (`QueryClient` con `retry: 1`, `Api.configure`, espera el idioma antes de pintar):

<!-- src: project/usage/react-app/src/main.tsx -->
```tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { createRoot } from 'react-dom/client';
import App from './App';
import { Api } from '@lib/api';
import { I18n } from '@lib/i18n';

Api.configure({ baseUrl: 'http://localhost:8199' });

const queryClient = new QueryClient({ defaultOptions: { queries: { retry: 1 } } });

void I18n.ready().then(() =>
  createRoot(document.getElementById('root') as HTMLElement).render(
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  )
);
```

- **Skill:** [`deck-front-rules`](../suit/front/deck-front-rules/SKILL.md) · **Definido en:** [`state-and-data.md`](../suit/front/deck-front-rules/assets/rules/state-and-data.md)
- **Dependencias del proyecto** (el deck **no** las verifica salvo i18n): `zustand`, `@tanstack/react-query`.

---

## 7. Endpoints y core

**Qué es.** El contrato de cada endpoint se genera desde OpenAPI en `docs/endpoints/`; de ahí sale su carpeta en `core/` (service, query, mapper, tipos); un índice traza qué vista usa qué endpoint.

**Flujo:** `/deck-front-endpoint-doc` → `docs/endpoints/<servicio>/<versión>/<path>/<último>.<método>.md` → `/deck-front-core-make` → `core/<recurso>/<versión>/<acción>.<método>/` → `/deck-front-endpoint-index` (traza y hook).

**Estructura real del core de la app de ejemplo:**

<!-- tree: project/usage/react-app/src/core -->
```
core/
├── roles/
│   └── v2/
│       ├── detail.get/
│       │   ├── __test__/
│       │   │   └── mapRoleDetail.test.ts
│       │   ├── detail.type.ts
│       │   ├── getRoleDetail.ts
│       │   ├── mapRoleDetail.ts
│       │   └── useGetRoleDetail.ts
│       ├── index.ts
│       └── roles.keys.ts
└── users/
    └── v2/
        ├── create.post/
        │   ├── create.type.ts
        │   ├── createUser.ts
        │   └── useCreateUser.ts
        ├── detail.get/
        │   ├── __test__/
        │   │   └── mapUserDetail.test.ts
        │   ├── detail.type.ts
        │   ├── getUserDetail.ts
        │   ├── mapUserDetail.ts
        │   └── useGetUserDetail.ts
        ├── list.get/
        │   ├── __test__/
        │   │   └── mapUsersList.test.ts
        │   ├── getUsersList.ts
        │   ├── list.type.ts
        │   ├── mapUsersList.ts
        │   └── useGetUsersList.ts
        ├── remove.delete/
        │   ├── removeUser.ts
        │   └── useRemoveUser.ts
        ├── update.put/
        │   ├── update.type.ts
        │   ├── updateUser.ts
        │   └── useUpdateUser.ts
        ├── index.ts
        └── users.keys.ts
```

**La lib `Api`** (clase estática con `fetch`; es lo único de este flujo que se copia tal cual al proyecto, a `src/lib/api/index.ts`, con `/deck-core-add api`):

<!-- src: project/libs/src/lib/api/index.ts -->
```ts
interface ApiConfig {
  baseUrl: string;
  getHeaders?: () => Record<string, string>;
}

interface RequestOptions {
  params?: object;
  body?: unknown;
  signal?: AbortSignal;
}

/**
 * Cliente HTTP del proyecto. Los services de `core` lo usan con el path literal del endpoint, incluida la versión.
 *
 * Configuración: `Api.configure({ baseUrl, getHeaders })`. `params` es un objeto plano (se omiten los `undefined`). `baseUrl` es `string` (origen del backend; vacío usa el origen de la página). `getHeaders` es una función opcional que devuelve cabeceras extra (por ejemplo `Authorization`).
 *
 * @example
 * Api.configure({ baseUrl: import.meta.env.VITE_API_URL, getHeaders: () => ({ Authorization: `Bearer ${token}` }) });
 * const users = await Api.get<UsersListOutput>('/v2/users/list', { params: { pnum: 1 } });
 */
export class Api {
  private static config: ApiConfig = { baseUrl: '' };

  static configure(config: ApiConfig) {
    Api.config = config;
  }

  static get<T>(path: string, options?: RequestOptions) {
    return Api.request<T>('GET', path, options);
  }

  static post<T>(path: string, options?: RequestOptions) {
    return Api.request<T>('POST', path, options);
  }

  static put<T>(path: string, options?: RequestOptions) {
    return Api.request<T>('PUT', path, options);
  }

  static patch<T>(path: string, options?: RequestOptions) {
    return Api.request<T>('PATCH', path, options);
  }

  static delete<T>(path: string, options?: RequestOptions) {
    return Api.request<T>('DELETE', path, options);
  }

  private static buildUrl(path: string, params: object = {}) {
    const url = new URL(path, Api.config.baseUrl || globalThis.location.origin);
    for (const [key, value] of Object.entries(params)) {
      if (value === undefined) continue;
      url.searchParams.set(key, String(value));
    }
    return url;
  }

  private static async request<T>(
    method: string,
    path: string,
    options: RequestOptions = {}
  ): Promise<T> {
    const response = await fetch(Api.buildUrl(path, options.params), {
      method,
      headers: { 'Content-Type': 'application/json', ...Api.config.getHeaders?.() },
      body: JSON.stringify(options.body),
      signal: options.signal,
    });
    if (!response.ok) throw new Error(`${method} ${path} → ${response.status}`);
    if (response.status === 204) return undefined as T;
    return (await response.json()) as T;
  }
}
```

**La query y las keys de un endpoint:**

<!-- src: project/usage/react-app/src/core/users/v2/list.get/useGetUsersList.ts -->
```ts
import { useQuery } from '@tanstack/react-query';
import { USERS_KEYS } from '@core/users/v2/users.keys';
import { getUsersList } from './getUsersList';
import type { UsersListInput } from './list.type';

/**
 * Query de la lista de usuarios.
 *
 * @param params - `UsersListInput`. Paginación.
 */
export const useGetUsersList = (params: UsersListInput) =>
  useQuery({
    queryKey: USERS_KEYS.list(params),
    queryFn: () => getUsersList(params),
  });
```

<!-- src: project/usage/react-app/src/core/users/v2/users.keys.ts -->
```ts
import type { UsersListInput } from './list.get/list.type';

const PREFIX = 'users';

export const USERS_KEYS = {
  all: [PREFIX] as const,
  list: (params: UsersListInput) => [PREFIX, 'list', params] as const,
  detail: (id: number) => [PREFIX, 'detail', id] as const,
};
```

**Tipos del contrato y API pública del recurso** (`index.ts` solo exporta queries y tipos, nunca services):

<!-- src: project/usage/react-app/src/core/users/v2/list.get/list.type.ts -->
```ts
export interface UsersListInput {
  pnum: number;
  size: number;
}

export interface UsersListOutput {
  data: Array<{
    usuarioId: number;
    nombre: string;
    email: string | null;
    estado: 'activo' | 'baja';
  }>;
  totalCount: number;
}

export interface UsersListMapped {
  items: Array<{ id: number; name: string; email: string | null; active: boolean }>;
  total: number;
}
```

<!-- src: project/usage/react-app/src/core/users/v2/index.ts -->
```ts
export { useCreateUser } from './create.post/useCreateUser';
export { useGetUserDetail } from './detail.get/useGetUserDetail';
export { useGetUsersList } from './list.get/useGetUsersList';
export { useRemoveUser } from './remove.delete/useRemoveUser';
export { useUpdateUser } from './update.put/useUpdateUser';
export type { UsersListInput, UsersListMapped } from './list.get/list.type';
export { USERS_KEYS } from './users.keys';
```

**La prueba del mapper** (obligatoria, en el `__test__/` de la carpeta):

<!-- src: project/usage/react-app/src/core/users/v2/list.get/__test__/mapUsersList.test.ts -->
```ts
import { describe, expect, it } from 'vitest';
import mapUsersList from '@core/users/v2/list.get/mapUsersList';

describe('mapUsersList', () => {
  it('traduce los campos del backend y marca baja como inactivo', () => {
    const mapped = mapUsersList({
      data: [
        { usuarioId: 1, nombre: 'Ana', email: 'a@b.c', estado: 'activo' },
        { usuarioId: 2, nombre: 'Luis', email: null, estado: 'baja' },
      ],
      totalCount: 2,
    });
    expect(mapped).toEqual({
      items: [
        { id: 1, name: 'Ana', email: 'a@b.c', active: true },
        { id: 2, name: 'Luis', email: null, active: false },
      ],
      total: 2,
    });
  });
});
```

**Ejemplos generados** (no se escriben a mano): el contrato [`list.get.md`](../project/usage/react-app/docs/endpoints/api/v2/users/list.get.md) y el [`DOMAIN.md`](../project/usage/react-app/src/views/users/DOMAIN.md) de la vista.

| Qué viaja | De dónde | A dónde |
| --- | --- | --- |
| Lib `Api` | [`project/libs/src/lib/api/`](../project/libs/src/lib/api) | `src/lib/api/` (con su prueba), por `/deck-core-add api` |
| Hook `refresh-index` | [`refresh-index.mjs`](../suit/front/deck-front-endpoint-index/assets/hooks/refresh-index.mjs) | `.claude/hooks/haui-refresh-index.mjs` |
| Carpetas de `core/` | se **generan** por endpoint desde plantillas ([`templates.md`](../suit/front/deck-front-core-make/references/templates.md)) | `src/core/<recurso>/<versión>/` |

- **Skills:** [`deck-core-add`](../suit/core/deck-core-add/SKILL.md) (mueve `Api`) · [`deck-front-endpoint-doc`](../suit/front/deck-front-endpoint-doc/SKILL.md) · [`deck-front-core-make`](../suit/front/deck-front-core-make/SKILL.md) · [`deck-front-endpoint-index`](../suit/front/deck-front-endpoint-index/SKILL.md) · [`deck-front-domain-doc`](../suit/front/deck-front-domain-doc/SKILL.md)
- **Definido en:** [`core.md`](../suit/front/deck-front-rules/assets/rules/core.md) · [`endpoint-trace.md`](../suit/front/deck-front-rules/assets/rules/endpoint-trace.md) · [`templates.md`](../suit/front/deck-front-core-make/references/templates.md) · [`template.md` de DOMAIN](../suit/front/deck-front-domain-doc/references/template.md)
- **Dependencias del proyecto** (no se verifican): `@tanstack/react-query` para las queries.

---

## 8. Pruebas y cumplimiento automático

**Qué es.** Un `__test__/` por carpeta (obligatorio en mappers, libs y hooks con lógica), `oxlint` y `prettier` con la configuración del deck, y un **test de arquitectura** (vitest + `oxc-parser`) que hace cumplir las reglas.

**Configuración que se copia a la raíz del proyecto:**

<!-- src: suit/front/deck-front-tooling/assets/files/.oxlintrc.json -->
```json
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["typescript", "react", "react-hooks", "oxc", "import"],
  "categories": { "correctness": "error" },
  "env": { "browser": true, "es2022": true },
  "rules": {
    "react/react-in-jsx-scope": "off",
    "no-ternary": "error",
    "no-else-return": "error",
    "max-depth": ["error", 2],
    "no-console": ["error", { "allow": ["error", "warn"] }],
    "typescript/no-explicit-any": "error",
    "typescript/consistent-type-imports": "error",
    "import/no-cycle": "error"
  },
  "ignorePatterns": ["node_modules", "dist", "build", ".next", "coverage"],
  "overrides": [
    {
      "files": ["**/*.test.ts", "**/*.test.tsx", "tests/**", "e2e/**"],
      "rules": { "no-console": "off", "max-depth": "off" }
    }
  ]
}
```

<!-- src: suit/front/deck-front-tooling/assets/files/.prettierrc -->
```json
{
  "semi": true,
  "singleQuote": true,
  "trailingComma": "es5",
  "printWidth": 100,
  "tabWidth": 2,
  "arrowParens": "avoid",
  "endOfLine": "lf"
}
```

<!-- src: suit/front/deck-front-tooling/assets/files/.prettierignore -->
```text
node_modules
dist
build
.next
coverage
.claude
.haui-deck
docs/endpoints
**/DOMAIN.md
**/*.locale.ts
**/i18n/index.ts
tests/architecture/
```

**Lo que se instala en `tests/architecture/`:**

<!-- tree: project/usage/react-app/tests/architecture -->
```
architecture/
├── app-components.test.ts
├── block-rules.test.ts
├── exports-have-consumer.test.ts
├── folder-size.test.ts
├── haui-config.d.mts
├── haui-config.mjs
├── i18n-literals.test.ts
├── i18n-scope.test.ts
├── import-style.test.ts
├── layers.test.ts
├── no-comments.test.ts
├── one-main-symbol.test.ts
├── scope-placement.test.ts
├── source-found.test.ts
├── support.ts
├── tests-exist.test.ts
└── views-nesting.test.ts
```

| Prueba | Qué comprueba |
| --- | --- |
| `no-comments` | solo `// TODO:`, directivas y un JSDoc en la API pública |
| `one-main-symbol` | un símbolo principal por archivo y el archivo se llama como él |
| `exports-have-consumer` | cada export lo importa otro archivo |
| `layers` | quién importa de quién; una lib se importa por su `index` |
| `import-style` | nunca `../` |
| `folder-size` | aviso a 10 elementos, fallo a 20 |
| `views-nesting` | máximo 4 niveles de vistas |
| `scope-placement` | cada hook, lib, store o común en el ancestro común más bajo |
| `block-rules` | el bloque no contiene componentes ni bloques y es de un solo componente |
| `app-components` | un componente de app lo alcanzan 2 o más vistas |
| `tests-exist` | mappers y libs tienen su prueba en `__test__/` |
| `source-found` | no pasa en vacío si no hay código |
| `i18n-literals`, `i18n-scope` | los instala `deck-front-i18n` (sección 9) |

| Qué viaja | De dónde | A dónde |
| --- | --- | --- |
| Configuración | [`assets/files/`](../suit/front/deck-front-tooling/assets/files) (`.oxlintrc.json`, `.prettierrc`, `.prettierignore`) | raíz del proyecto |
| Test de arquitectura | [`assets/files/tests/architecture/*.tmpl`](../suit/front/deck-front-tooling/assets/files/tests/architecture) (13 archivos) | `tests/architecture/` (sin `.tmpl`) |

- **Skill:** [`deck-front-tooling`](../suit/front/deck-front-tooling/SKILL.md)
- **Definido en:** [`code-quality.md` § Pruebas y § herramientas](../suit/front/deck-front-rules/assets/rules/code-quality.md) · [`architecture.md`](../suit/front/deck-front-rules/assets/rules/architecture.md)
- **Dependencias** (`install` las informa en `missing`, no las instala): `oxlint`, `prettier`, `vitest`, `oxc-parser`, `typescript`, `@types/node`.

---

## 9. i18n

**Qué es.** i18n opcional: se activa con `libs.i18n` en el config (ver la sección 1). Un diccionario por vista (y por componente reutilizable), con el idioma principal como fuente; los demás los genera la skill. `useT` da la función de traducción tipada; `t.rich` muestra variables con componentes.

**Estructura real de la vista de ejemplo y del componente raíz:**

<!-- tree: project/usage/react-app/src/views/users/i18n -->
```
i18n/
├── en.locale.ts
├── es.locale.ts
└── index.ts
```

<!-- tree: project/usage/react-app/src/i18n -->
```
i18n/
├── en.locale.ts
├── es.locale.ts
└── index.ts
```

**El idioma principal** (lo escribes tú): texto, inserción, selección por valor y reglas numéricas:

<!-- src: project/usage/react-app/src/views/users/i18n/es.locale.ts -->
```ts
export default {
  'header.title': 'Usuarios',
  'header.name': 'Nombre',
  'header.create': 'Crear usuario',
  'header.createError': 'No se pudo crear el usuario',
  'list.loading': 'Cargando usuarios…',
  'list.loadError': 'No se pudo cargar la lista',
  'list.inactive': ' (baja)',
  'list.remove': 'Eliminar {name}',
  'list.previous': 'Anterior',
  'list.next': 'Siguiente',
  'list.page': 'Página {page} de {last}',
  'list.shown': 'Mostrando {count} de {total} usuarios',
  'list.total': {
    '=0': 'Sin usuarios',
    '=1': 'Un usuario',
    '<=10': '{value} usuarios',
    '>10': 'Muchos usuarios ({value})',
  },
} as const;
```

**El idioma generado** (cabecera de «generado», tipado contra el principal):

<!-- src: project/usage/react-app/src/views/users/i18n/en.locale.ts -->
```ts
// Generado por /deck-front-i18n. No modificar: las correcciones a mano se respetan.
import type { Translation } from '@lib/i18n';
import type es from './es.locale';

export default {
  'header.title': 'Users',
  'header.name': 'Name',
  'header.create': 'Create user',
  'header.createError': 'Could not create the user',
  'list.loading': 'Loading users…',
  'list.loadError': 'Could not load the list',
  'list.inactive': ' (inactive)',
  'list.remove': 'Delete {name}',
  'list.previous': 'Previous',
  'list.next': 'Next',
  'list.page': 'Page {page} of {last}',
  'list.shown': 'Showing {count} of {total} users',
  'list.total': {
    '=0': 'No users',
    '=1': 'One user',
    '<=10': '{value} users',
    '>10': 'Many users ({value})',
  },
} as const satisfies Translation<typeof es>;
```

**El `index.ts` generado** (es lo que importan los componentes con `@views/users/i18n`):

<!-- src: project/usage/react-app/src/views/users/i18n/index.ts -->
```ts
import { I18n } from '@lib/i18n';
import es from './es.locale';

export const i18n = I18n.define(es, {
  en: () => import('./en.locale'),
});
```

**Uso en un componente** (`t`, `t.rich`, reglas numéricas): ver `MainContentUsers/index.tsx` en la sección 4.

### El código de la librería (lo que viaja al proyecto)

**`src/lib/i18n/index.ts`**: clase `I18n` (idioma activo con zustand + persist, `detect`, `htmlLang`, carga bajo demanda, traducción, reglas):

<!-- src: project/libs/src/lib/i18n/index.ts -->
```ts
import { createJSONStorage, persist } from 'zustand/middleware';
import type { StateStorage } from 'zustand/middleware';
import { createStore } from 'zustand/vanilla';
import { DETECT, HTML_LANG, LOCALES, MAIN_LOCALE } from './locales';
import type {
  Bundle,
  Dictionary,
  Loaders,
  Locale,
  Part,
  PlainTranslator,
  Translation,
} from './i18n.type';

const STORAGE_KEY = 'locale';
const RULE_PATTERN = /^(<=|>=|=|<|>)(-?\d+(?:\.\d+)?)$/;
const PLACEHOLDER = /\{(\w+)\}/g;

const memory = new Map<string, string>();

const memoryStorage: StateStorage = {
  getItem: name => memory.get(name) ?? null,
  setItem: (name, value) => {
    memory.set(name, value);
  },
  removeItem: name => {
    memory.delete(name);
  },
};

const availableStorage = (): StateStorage => {
  try {
    return globalThis.localStorage ?? memoryStorage;
  } catch {
    return memoryStorage;
  }
};

const isLocale = (value: unknown): value is Locale => LOCALES.includes(value as Locale);

const matchLocale = (tag: string): Locale | undefined => {
  const lower = tag.toLowerCase();
  const language = lower.split('-')[0];
  const exact = LOCALES.find(locale => locale.toLowerCase() === lower);
  return exact ?? LOCALES.find(locale => locale.toLowerCase().split('-')[0] === language);
};

const detectedLocale = (): Locale => {
  if (!DETECT) return MAIN_LOCALE;
  for (const tag of globalThis.navigator?.languages ?? []) {
    const match = matchLocale(tag);
    if (match) return match;
  }
  return MAIN_LOCALE;
};

const syncHtmlLang = (locale: Locale) => {
  const root = globalThis.document?.documentElement;
  if (!HTML_LANG || !root) return;
  root.lang = locale;
};

const localeStore = createStore<{ locale: Locale }>()(
  persist(() => ({ locale: detectedLocale() }), {
    name: STORAGE_KEY,
    storage: createJSONStorage(availableStorage),
    merge: (persisted, current) => {
      const saved = (persisted as { locale?: unknown } | undefined)?.locale;
      if (isLocale(saved)) return { ...current, locale: saved };
      return current;
    },
  })
);

const RULES: Record<string, (value: number, limit: number) => boolean> = {
  '=': (value, limit) => value === limit,
  '<': (value, limit) => value < limit,
  '<=': (value, limit) => value <= limit,
  '>': (value, limit) => value > limit,
  '>=': (value, limit) => value >= limit,
};

syncHtmlLang(localeStore.getState().locale);
localeStore.subscribe(state => syncHtmlLang(state.locale));

/**
 * Idioma activo, carga de diccionarios y traducción con inserción de valores, selección por valor y reglas numéricas.
 *
 * El idioma inicial es el guardado o, en la primera visita, el del navegador si está en `locales` (`detect`); `<html lang>` sigue al idioma activo (`htmlLang`). `I18n.define(main, loaders)` junta el diccionario del idioma principal (en el bundle) con los demás (bajo demanda) y lo registra. `await I18n.setLocale('en')` carga ese idioma en todos los diccionarios registrados antes de cambiar, lo guarda y repinta a quien use `useT`, sin parpadeo. `await I18n.ready()` hace lo mismo con el idioma guardado y se espera antes del primer render.
 *
 * @example
 * export const i18n = I18n.define(es, { en: () => import('./en.locale') });
 */
export class I18n {
  private static bundles = new Set<{ load: (locale: Locale) => Promise<void> }>();

  private static requests = 0;

  static getLocale(): Locale {
    return localeStore.getState().locale;
  }

  static subscribe(listener: () => void) {
    return localeStore.subscribe(listener);
  }

  static async setLocale(locale: Locale) {
    I18n.requests += 1;
    const request = I18n.requests;
    await I18n.preload(locale);
    if (request !== I18n.requests) return;
    localeStore.setState({ locale });
  }

  static ready() {
    return I18n.preload(I18n.getLocale());
  }

  static define<D extends Dictionary>(main: D, loaders: Loaders<D> = {}): Bundle<D> {
    const cache = new Map<Locale, Translation<D>>();
    const bundle: Bundle<D> = {
      main,
      get: locale => cache.get(locale) ?? main,
      load: async locale => {
        const loader = loaders[locale];
        if (!loader || cache.has(locale)) return;
        cache.set(locale, (await loader()).default);
      },
    };
    I18n.bundles.add(bundle);
    return bundle;
  }

  static translator<D extends Dictionary>(dictionary: Dictionary): PlainTranslator<D> {
    return ((key: string, arg?: unknown) =>
      I18n.translate(dictionary, key, arg)) as unknown as PlainTranslator<D>;
  }

  static parts(dictionary: Dictionary, key: string, arg?: unknown): Part[] {
    const resolved = I18n.resolve(dictionary, key, arg);
    if (!resolved) return [key];
    return I18n.split(resolved.text, resolved.params);
  }

  private static async preload(locale: Locale) {
    await Promise.allSettled([...I18n.bundles].map(bundle => bundle.load(locale)));
  }

  private static translate(dictionary: Dictionary, key: string, arg: unknown): string {
    const resolved = I18n.resolve(dictionary, key, arg);
    if (!resolved) return key;
    return I18n.fill(resolved.text, resolved.params);
  }

  private static resolve(dictionary: Dictionary, key: string, arg: unknown) {
    const entry = dictionary[key];
    if (entry === undefined) return undefined;
    const params = I18n.paramsOf(arg);
    if (typeof entry === 'string') return { text: entry, params };
    const selector = I18n.selectorOf(arg);
    const text = I18n.pick(entry, selector);
    if (text === undefined) return undefined;
    return { text, params: { ...params, value: selector } };
  }

  private static split(text: string, params: Record<string, unknown>): Part[] {
    const parts: Part[] = [];
    let last = 0;
    for (const match of text.matchAll(PLACEHOLDER)) {
      if (match.index > last) parts.push(text.slice(last, match.index));
      parts.push({ name: match[1], value: String(params[match[1]] ?? match[0]) });
      last = match.index + match[0].length;
    }
    if (last < text.length) parts.push(text.slice(last));
    return parts;
  }

  private static paramsOf(arg: unknown): Record<string, unknown> {
    if (typeof arg === 'object' && arg !== null) return arg as Record<string, unknown>;
    return {};
  }

  private static selectorOf(arg: unknown): unknown {
    if (typeof arg === 'object' && arg !== null) return (arg as { value?: unknown }).value;
    return arg;
  }

  private static pick(
    entry: { readonly [caseKey: string]: string },
    selector: unknown
  ): string | undefined {
    for (const [key, text] of Object.entries(entry)) {
      if (I18n.matches(key, selector)) return text;
    }
    return entry.other;
  }

  private static matches(key: string, selector: unknown): boolean {
    if (key === 'other') return false;
    const rule = RULE_PATTERN.exec(key);
    if (!rule) return String(selector) === key;
    return typeof selector === 'number' && RULES[rule[1]](selector, Number(rule[2]));
  }

  private static fill(text: string, params: Record<string, unknown>): string {
    return text.replace(PLACEHOLDER, (match, name: string) => String(params[name] ?? match));
  }
}

export { DETECT, HTML_LANG, LOCALES, MAIN_LOCALE } from './locales';
export type {
  Bundle,
  Dictionary,
  Locale,
  Part,
  PlainTranslator,
  Translation,
  Translator,
} from './i18n.type';
```

**`src/lib/i18n/i18n.type.ts`**: el tipado de claves, variables y selección:

<!-- src: project/libs/src/lib/i18n/i18n.type.ts -->
```ts
import type { ReactNode } from 'react';
import type { LOCALES } from './locales';

export type Locale = (typeof LOCALES)[number];

type Value = string | number | boolean;

type Entry = string | { readonly [caseKey: string]: string };

export type Dictionary = { readonly [key: string]: Entry };

type Placeholders<S extends string> = S extends `${string}{${infer P}}${infer Rest}`
  ? P | Placeholders<Rest>
  : never;

type Params<P extends string> = { [K in P]: Value };

type RuleKey = `${'=' | '<' | '<=' | '>' | '>='}${number}`;

type CaseKeys<E> = Exclude<keyof E, 'other'>;

type CaseTexts<E> = E[keyof E] & string;

type Extra<E> = Exclude<Placeholders<CaseTexts<E>>, 'value'>;

type Exact<K> = K extends 'true' ? true : K extends 'false' ? false : K;

type Selector<E> = [CaseKeys<E>] extends [RuleKey]
  ? number
  : 'other' extends keyof E
    ? Value
    : Exact<CaseKeys<E>>;

type Args<E> = E extends string
  ? [Placeholders<E>] extends [never]
    ? []
    : [params: Params<Placeholders<E>>]
  : [Extra<E>] extends [never]
    ? [value: Selector<E>]
    : [params: { value: Selector<E> } & Params<Extra<E>>];

type RenderableNames<E> = E extends string ? Placeholders<E> : Placeholders<CaseTexts<E>>;

type Renderers<E> = { readonly [P in RenderableNames<E>]?: (value: string) => ReactNode };

type RichArgs<E> = [...Args<E>, renderers: Renderers<E>];

export type Part = string | { readonly name: string; readonly value: string };

export type PlainTranslator<D extends Dictionary> = <K extends keyof D & string>(
  key: K,
  ...args: Args<D[K]>
) => string;

type RichTranslator<D extends Dictionary> = <K extends keyof D & string>(
  key: K,
  ...args: RichArgs<D[K]>
) => ReactNode;

export type Translator<D extends Dictionary> = PlainTranslator<D> & {
  readonly rich: RichTranslator<D>;
};

export type Translation<D extends Dictionary> = {
  readonly [K in keyof D]: D[K] extends string ? string : { readonly [C in keyof D[K]]: string };
};

export type Loaders<D extends Dictionary> = Partial<
  Record<Locale, () => Promise<{ default: Translation<D> }>>
>;

export interface Bundle<D extends Dictionary> {
  get: (locale: Locale) => Dictionary;
  load: (locale: Locale) => Promise<void>;
  main: D;
}
```

**`src/hooks/useT.ts`**:

<!-- src: project/libs/src/hooks/useT.ts -->
```ts
import {
  Fragment,
  createElement,
  useEffect,
  useMemo,
  useReducer,
  useSyncExternalStore,
} from 'react';
import type { ReactNode } from 'react';
import { I18n } from '@lib/i18n';
import type { Bundle, Dictionary, Part, Translator } from '@lib/i18n';

type Renderers = Record<string, (value: string) => ReactNode>;

const renderPart = (part: Part, index: number, renderers: Renderers): ReactNode => {
  if (typeof part === 'string') return part;
  const render = renderers[part.name];
  if (!render) return part.value;
  return createElement(Fragment, { key: index }, render(part.value));
};

/**
 * Función de traducción del idioma activo para un diccionario (`i18n` de su ámbito).
 *
 * Carga el idioma activo si aún no está en memoria y repinta al cambiar de idioma. Las claves, las variables y los valores posibles están tipados desde el diccionario principal. `t.rich(clave, datos, renderers)` devuelve un nodo de React y muestra cada `{variable}` con su renderer (una variable sin renderer se inserta como texto).
 *
 * @param bundle - `Bundle`. El `i18n` generado en la carpeta `i18n/` del ámbito.
 *
 * @example
 * const t = useT(i18n);
 * <h1>{t('title')}</h1>
 * <p>{t.rich('welcome', { name }, { name: value => <strong>{value}</strong> })}</p>
 */
export const useT = <D extends Dictionary>(bundle: Bundle<D>): Translator<D> => {
  const locale = useSyncExternalStore(I18n.subscribe, I18n.getLocale, I18n.getLocale);
  const [, refresh] = useReducer((count: number) => count + 1, 0);

  useEffect(() => {
    void bundle.load(locale).then(() => refresh());
  }, [bundle, locale]);

  const dictionary = bundle.get(locale);
  return useMemo(() => {
    const plain = I18n.translator<D>(dictionary);
    const rich = (key: string, ...args: unknown[]) => {
      const renderers = (args.at(-1) ?? {}) as Renderers;
      const [arg] = args.slice(0, -1);
      const nodes = I18n.parts(dictionary, key, arg).map((part, index) =>
        renderPart(part, index, renderers)
      );
      return createElement(Fragment, null, ...nodes);
    };
    return Object.assign(plain, { rich }) as unknown as Translator<D>;
  }, [dictionary]);
};
```

**`src/lib/i18n/locales.ts`** (se **genera** desde el config, no se copia):

<!-- src: project/usage/react-app/src/lib/i18n/locales.ts -->
```ts
export const LOCALES = ['es', 'en'] as const;

export const MAIN_LOCALE: (typeof LOCALES)[number] = 'es';

export const DETECT = true;

export const HTML_LANG = true;
```

### Qué contiene el catálogo y qué contiene la skill

La **librería** vive en `project/libs` y la mueve `/deck-core-add i18n`; la **skill** `deck-front-i18n` solo trae la lógica (validar, generar idiomas):

<!-- tree: project/libs/src -->
```
src/
├── hooks/
│   ├── __test__/
│   │   └── useT.test.ts
│   └── useT.ts
└── lib/
    ├── api/
    │   ├── __test__/
    │   │   └── Api.test.ts
    │   └── index.ts
    └── i18n/
        ├── __test__/
        │   └── I18n.test.ts
        ├── i18n.type.ts
        ├── index.ts
        └── locales.ts
```

<!-- tree: suit/front/deck-front-i18n -->
```
deck-front-i18n/
├── scripts/
│   ├── haui-config.mjs
│   └── i18n.mjs
└── SKILL.md
```

| Qué viaja | De dónde | A dónde | Lo mueve |
| --- | --- | --- | --- |
| Librería, hook y pruebas | [`project/libs/src/`](../project/libs/src) (`lib/i18n`, `hooks`) | `src/lib/i18n/`, `src/hooks/`, `__test__/` | `/deck-core-add i18n` |
| Tests de arquitectura | [`project/libs/tests/architecture/`](../project/libs/tests/architecture) | `tests/architecture/i18n-literals.test.ts`, `i18n-scope.test.ts` | `/deck-core-add i18n` |
| `locales.ts` | lo genera [`i18n.mjs install`](../suit/front/deck-front-i18n/scripts/i18n.mjs) desde el config | `src/lib/i18n/locales.ts` | `/deck-front-i18n install` |
| `en.locale.ts` e `index.ts` de cada vista | los genera `i18n.mjs apply` | en cada vista | `/deck-front-i18n` |

**Comandos de `deck-front-i18n`:** `check` (valida el config y el estado; un idioma inexistente detiene todo sin escribir), `status`, `install`, `index`, `apply`.

- **Skills:** [`deck-front-i18n`](../suit/front/deck-front-i18n/SKILL.md) (`/deck-front-i18n`) y [`deck-core-add`](../suit/core/deck-core-add/SKILL.md) (mueve la librería)
- **Definido en:** [`i18n.md`](../suit/front/deck-front-rules/assets/rules/i18n.md) · manifiesto [`i18n.json`](../project/libs/catalog/i18n.json)
- **Se comprueba con:** `i18n-literals` (sin texto literal en el JSX), `i18n-scope` (dónde pueden estar los diccionarios) y las pruebas de la lib y del hook.
- **Dependencias:** `zustand`, `react`, `react-dom`, listadas en el manifiesto con la versión de `project/libs/package.json`; `/deck-core-add` las propone e instala con tu aprobación.

---

## 10. Commits y git

**Qué es.** Conventional Commits con un emoji de gitmoji, descripción en español e imperativo. Claude nunca hace commit, push ni ramas sin que lo pidas.

**Formato:** `<tipo>(<alcance>)!: <emoji> <descripción>`. Ejemplo: `feat(users): ✨ agrega la paginación de la lista`.

- **Skill:** [`deck-front-rules`](../suit/front/deck-front-rules/SKILL.md) · **Definido en:** [`commits.md`](../suit/front/deck-front-rules/assets/rules/commits.md)

---

## 11. Lo que todavía no existe

Tokens `--st-*`, Tailwind, shadcn, `/deck-add` y los componentes (`base` y `periodo`), reglas de diseño y UX, catálogo de librerías (arrow, workers, fflate, howler, validadores), variantes Next y Preact, back, infra, hooks genéricos, plugins e ideate. El orden y los criterios de salida están en el [roadmap](ROADMAP.md).

---

## 12. Catálogo de librerías y cómo se mueven

**Qué es.** Las librerías con código viven en el mini repo [`project/libs/`](../project/libs): archivos reales bajo `src/` (los mismos alias que un proyecto), sus pruebas, un `package.json` y un manifiesto `catalog/<nombre>.json`. `pnpm -C project/libs check` corre tipos, lint, formato y pruebas, así lo que se copia ya funciona. Una sola skill, [`/deck-core-add`](../suit/core/deck-core-add/SKILL.md), las mueve a un proyecto: `list`, `plan` (muestra qué haría, sin escribir), `apply --install` o `--no-install`.

**Manifiesto de `api`** (sin dependencias):

<!-- src: project/libs/catalog/api.json -->
```json
{
  "description": "Cliente HTTP estático sobre fetch que usan los services de core (Api.get, post, put, patch, delete, configure)",
  "version": 1,
  "dependencies": [],
  "files": [
    "src/lib/api/index.ts",
    "src/lib/api/__test__/Api.test.ts"
  ],
  "notes": [
    "Configura el origen del backend una vez, en main.tsx: Api.configure({ baseUrl })"
  ]
}
```

**Manifiesto de `i18n`** (con dependencias, una necesidad de otra skill y notas):

<!-- src: project/libs/catalog/i18n.json -->
```json
{
  "description": "i18n opcional: clase I18n, hook useT con t.rich y los tests de arquitectura i18n-literals e i18n-scope",
  "version": 1,
  "dependencies": [
    "zustand",
    "react",
    "react-dom"
  ],
  "files": [
    "src/lib/i18n/index.ts",
    "src/lib/i18n/i18n.type.ts",
    "src/lib/i18n/__test__/I18n.test.ts",
    "src/hooks/useT.ts",
    "src/hooks/__test__/useT.test.ts",
    "tests/architecture/i18n-literals.test.ts",
    "tests/architecture/i18n-scope.test.ts",
    "tests/architecture/haui-config.mjs",
    "tests/architecture/haui-config.d.mts"
  ],
  "needs": [
    "tests/architecture/support.ts"
  ],
  "notes": [
    "Falta generar lib/i18n/locales.ts desde libs.i18n: ejecuta /deck-front-i18n install",
    "Los tests i18n-literals e i18n-scope usan tests/architecture/support.ts: instala /deck-front-tooling"
  ]
}
```

| Campo | Para qué |
| --- | --- |
| `files` | rutas dentro de `project/libs`; `src/lib/…` va a `paths.lib`, `src/hooks/…` a `paths.hooks` (y `components`, `core`, `views`, `store`); lo demás (`tests/…`) conserva su ruta |
| `dependencies`, `devDependencies` | nombres de paquete; la versión sale de `project/libs/package.json` (la que se probó). Si faltan en el proyecto, se proponen |
| `requires` | otras librerías del catálogo que se mueven antes |
| `needs` | archivos que deben existir (de otra skill, p. ej. `tests/architecture/support.ts`) |
| `notes` | lo que hay que hacer después (p. ej. generar `locales.ts`) |

**Flujo** (así se ve, con `i18n` en un proyecto sin dependencias):

1. `/deck-core-add i18n` → muestra el plan: 7 archivos nuevos; faltan `zustand@^5.1.1`, `react@^19.3.1` y `react-dom@^19.3.1`; falta `tests/architecture/support.ts` (`/deck-front-tooling`).
2. Te pregunta si instala. Si aceptas: `pnpm add zustand@^5.1.1 react@^19.3.1 react-dom@^19.3.1` (usa pnpm, yarn, bun o npm según el lockfile) y copia los archivos. Si no: copia los archivos y deja las dependencias pendientes. Sin una de las dos opciones el script se niega.
3. Lo copiado se registra por hash en `.haui-deck/libs.lock.json`: un archivo que editaste no se pisa salvo con `--force`; uno que no tocaste se actualiza cuando el catálogo cambia.

**De dónde salen los archivos.** De `github:haui-ju/haui-deck` en `main` (clon parcial: solo `project/libs`), así que las skills quedan livianas y los archivos pesados no se copian a `.claude/skills/` de cada proyecto. Se cambia con `--source` y `--ref` (o `catalog` en `.haui-deck/config.yaml`; para un repositorio privado, su URL SSH). Una carpeta local sirve para desarrollar. Necesita red y acceso al repositorio.

**Cómo se agrega una librería de copia**: se escribe el código y su prueba en `project/libs/src/`, la dependencia en su `package.json` y un `catalog/<nombre>.json`; no hace falta una skill nueva.

### Librerías como paquete (`arrow`, el piloto)

Una librería genérica puede publicarse como paquete en vez de copiarse: `@haui-ju/<lib>` en GitHub Packages, versión exacta, y cada paquete sube de versión por su cuenta (changesets). El proyecto lo instala y lo importa: `import { Arrow } from '@haui-ju/arrow'`. Su manifiesto solo dice que es un paquete; la versión sale de su `package.json`:

<!-- src: project/libs/catalog/arrow.json -->
```json
{
  "kind": "package",
  "package": "@haui-ju/arrow",
  "description": "Filas de objetos a buffer Arrow IPC y de vuelta, con objetos anidados, arreglos, selección de columnas y recortes (clase estática Arrow)",
  "notes": ["Arrow es una clase estática: Arrow.createArrowBuffer(filas). En rupert era una instancia (new Arrow())."]
}
```json
```

`/deck-core-add arrow` muestra el plan (paquete, versión, líneas que faltan en el `.npmrc` y si `GITHUB_TOKEN` está en el entorno), espera tu aprobación y con `--install` escribe el `.npmrc` (usa `${GITHUB_TOKEN}`, nunca un token) y ejecuta `pnpm add --save-exact @haui-ju/arrow@1.0.0`. Un paquete no necesita rutas aprobadas porque no escribe en `src/`. Se publica con el workflow `publish-libs` (`pnpm check`, changesets y `changeset publish`); aún no se ha publicado ninguna versión.

- **Skill:** [`deck-core-add`](../suit/core/deck-core-add/SKILL.md)
- **Definido en:** [`SKILL.md`](../suit/core/deck-core-add/SKILL.md) y el spec [`core-add`](../openspec/specs/core-add/spec.md)
- **Se comprueba con:** `tests/core-add/add.test.mjs` (15 pruebas, incluido un repositorio git de verdad) y una instalación real con pnpm en un proyecto vacío.
