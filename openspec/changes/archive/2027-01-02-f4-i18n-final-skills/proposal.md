## Why

F4.67. Pasada final de la campaña (skills ejecutadas en proyectos nuevos y e2e): ejemplos que no compilan, archivos que se desfasan, criterios desiguales y la incompatibilidad del modo cookie con `cacheComponents` de Next.

## What Changes

- **`i18n.md`**: el ejemplo del selector compila (`setLocale(event.target.value as Locale)`).
- **`locale.map.ts`**: `check` lo marca desfasado si faltan o sobran idiomas respecto de `config.ts`; `tidy`/`generate`/`apply` agregan los que faltan (con el nombre nativo de `Intl.DisplayNames` y `lang`/`dir`) y quitan los que ya no están, conservando las etiquetas editadas.
- **`i18n.md`** (modelo con backend): el navegador deja de esperar a `resolve` a los 10 s, así que un backend que tarda 10 s o más no aplica su idioma en esa visita (se aplica en la siguiente carga o al volver a la pestaña); `clearPending()` (instancia y `useLocale()`) se llama al cerrar sesión, con un ejemplo de logout; sección de `cacheComponents`.
- **Plantilla `saveLocale`** de React: parámetro `_locale` (pasa `noUnusedParameters`).
- **Regla de `src/`** en `deck-core-init` (avisa y no aprueba rutas si la app no tiene `src/`), `deck-core-rules` y `deck-core-add` (se niegan con el mismo mensaje que `deck-front-i18n`).
- **Códigos de salida**: `init` con `conflicts` y `check` con `ok: false` terminan con código 1.
- **`cacheComponents`**: en apps Next con `cacheComponents: true`, `init --routing cookie` devuelve `cacheComponents` en `conflicts`/`next` con la explicación (el modo cookie depende de la cookie en cada petición) y dos salidas: desactivarlo (muestra la línea de `next.config.ts`) o usar `--routing url`. Con `--write-next-config` (tras la aprobación del usuario) escribe `cacheComponents: false`. El modo URL se verifica compatible con `cacheComponents` y se documenta.
- **`SKILL.md`**: el `<ámbito>` de `apply` es la ruta de la carpeta que informa `status`; el comando `set` usa `${CLAUDE_SKILL_DIR}` de `deck-core-init`; qué hacer con `config.yaml.bak`.
- **`plan`** de `deck-core-add` informa los peers de `react`/`next` que no cumplen el rango del paquete.
- **Apps de `usage`**: `locale.map.ts` con nombres nativos (日本語, no «Japonés»).
- **e2e**: se revisan y estabilizan `i18n.spec.ts` «con el bundle lento…» (react) y `i18n-apps.spec.ts` «elegir otro idioma con el backend caído…» (turbo-web), y la prueba de pestañas en `nextjs`; `final.spec.ts` y `slow.spec.ts` quedan versionados como regresión (los `expect.soft` de mayúsculas pasan con F4.66).

## Capabilities

### Modified Capabilities
- `front-i18n`, `deck-init`, `core-rules`, `core-add`, `usage-backend`

## Impact

`suit/` (i18n, core-init, core-rules, core-add, front-rules), `tests/`, `project/usage/*` (locale.map.ts), `project/usage/e2e`.
