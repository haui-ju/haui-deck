## Decisiones

Fer decidió todo lo de abajo el 2026-12-25; el diseño completo con el código de uso está en `i18n.usage.md`.

- **Un paquete, varias entradas** (`.`, `/react`, y después `/next`, `/next/client`) frente a un paquete por framework. Se elige uno porque el 90 % es común y dos paquetes se desincronizarían; las entradas separan lo que depende de React.
- **Instancia con estado, no clase estática.** Los componentes cliente de Next se renderizan en el servidor: un store global compartiría el idioma entre peticiones. `createI18n` devuelve una instancia y el idioma viaja por el contexto de `I18nProvider`. Excepción a «las libs son clases estáticas»: la traducción pura sigue siendo estática; solo lo que tiene estado es instancia.
- **`resolve` y `persist` separados** (leer del backend, guardar), frente a un único `backend: { load, save }`. `persist` no es una lista: un texto (`storage`), una función (`save`) o `{ storage, save }`.
- **`setLocale` guarda, `applyLocale` no.** Aplicar un idioma que acaba de llegar del backend no debe devolverlo al backend.
- **Fallos.** `resolve` que falla, tarda más de `resolveTimeout` (1500 ms) o devuelve un idioma inexistente → `defaultLocale`, sin mirar la caché; que no devuelva nada → caché, navegador, `defaultLocale`. `save` que falla → el idioma no cambia, `setLocale` devuelve `false`, se registra con `console.error` y se llama a `onError`.
- **Variable que falta** se pinta vacía, no como `{name}`.
- **Estructura interna** según `architecture.md`: `lib/i18n/` (clase y tipos), `lib/i18n/store/createLocaleStore.ts`, `lib/loadScopes/`, `hooks/`, `components/I18nProvider/`, entradas en `react/`. Alias `@lib/*` y `@hooks/*` por paquete.
- **Tests** en `__test__/` de cada carpeta; son obligatorios (libs y hooks con lógica).

## Lo hecho antes de este change

Se hizo sin change y aquí se regulariza: `project/libs` vacío con su configuración (workspace pnpm, tsdown, changesets), `project/react` con el paquete `@haui-ju/i18n` en su primera forma (con `I18n.configure` estático), `project/usage/react-app` renombrado a `project/usage/react` y `project/usage/backend` borrado. Se respaldó en el scratchpad de la sesión; `arrow` y `api` vuelven al catálogo cuando se migren.

## Riesgos

- `'use client'` en las entradas compiladas por tsdown (se comprueba aquí para `/react`).
- El tipado por `Register` (module augmentation) con claves prefijadas: se valida con `usage/react`.

## Verificación en el navegador (2026-12-25)

`usage/react` compilado y servido con `vite preview`, probado con Chrome (Playwright, script fuera del repo):

- Navegador en `fr-FR` (idioma sin traducción): arranca en `es`, `<html lang="es">`.
- Cambiar el selector a `en`: cambia sin recargar, `<html lang="en">`, `t.rich` pinta `<strong>Café</strong>`, la regla numérica da «2 products» y la cookie `locale=en` queda escrita.
- Recargar: se queda en `en` (la caché local manda cuando `resolve` no devuelve nada).
- Navegador en `en-US` sin cookie: arranca en `en` (`detect`).
- Sin errores de página.

`resolve` lento o con un idioma inexistente no se probó en el navegador: la plantilla devuelve `undefined`; esos casos están cubiertos por las pruebas del paquete (`I18n.test.ts`).

Hallazgo: con `link:` el paquete y la app cargaban dos copias de React (`Cannot read properties of null (reading 'useContext')`). Se resuelve en la app con `resolve.dedupe: ['react', 'react-dom']` en `vite.config.ts`; con el paquete instalado desde el registro no ocurre porque `react` es peer. Next tendrá el mismo cuidado con `link:` (`f4-i18n-next`).
