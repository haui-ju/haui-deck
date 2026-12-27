## Why

`project/libs` estaba vacío y todos los paquetes vivían en `project/react`, aunque `api` y `query` no dependen de React y el nombre confundía. Los paquetes se organizan por capacidad (los adaptadores son subrutas), y habrá más (stores, componentes…).

## What Changes

- `project/react` se renombra a `project/libs` (se borra el `libs` vacío); `haui-react` pasa a `haui-libs`.
- Un solo workflow `publish-libs`; se borra `publish-react`.
- `usage/react` y `usage/nextjs` enlazan `../../libs/packages/*`; `repository.directory` de cada paquete apunta a `project/libs/packages/*`.
- `CLAUDE.md`, README y docs reflejan la nueva ruta. Los nombres publicados no cambian.

## Capabilities

### Modified Capabilities
- `core-add`: el catálogo sigue en `project/libs`, que ahora también aloja los paquetes

## Impact

`project/libs`, `project/usage/{react,nextjs}/package.json`, `.github/workflows`, `package.json` raíz, `CLAUDE.md`, specs y docs que citaban `project/react`.
