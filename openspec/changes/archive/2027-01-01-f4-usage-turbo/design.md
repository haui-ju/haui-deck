## Decisiones

- **Sin paquetes compartidos** para i18n: cada app tiene sus diccionarios; el objetivo es probar el paquete dentro de un monorepo, no compartir UI.
- **`resolve` y `save`**: en este change, `resolve` devuelve `undefined` y `save` es un stub (con `TODO`); la conexión al backend de F4.55 y el e2e son F4.57.
- **Puertos fijos** en los scripts `dev`/`start` de cada app (5194 y 5193).
- **create-turbo** se ejecuta sin interacción (`--package-manager pnpm`, sin instalar Git hooks ni inicializar git si la CLI lo permite); si la plantilla trae ESLint, se deja como viene.
- El monorepo no debe crear un repositorio git anidado (`.git` dentro de `project/usage/turbo`): si la CLI lo crea, se borra esa carpeta `.git` interna.
