## Decisiones

- Fuente única: `paths.core`. Lo escribe `deck-core-init` (detecta la carpeta) y `endpoint init` solo la lee; si `paths.core` no está aprobada, `init` se niega como el resto de las skills que escriben.
- Compatibilidad mínima: al leer, `paths.core ?? config.core`; al escribir `services:`, borra la clave raíz `core:` y avisa en su resultado (`removed: ['core']`). Sin bandera nueva.
- Monorepo: donde hoy `detectCore` devolvía `{ monorepo: true, core: null }`, el usuario define `paths.core` a mano antes de `init`; el script informa qué falta.
