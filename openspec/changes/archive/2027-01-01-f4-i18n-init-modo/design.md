## Decisiones

- **La pregunta la hace Claude** (en el `SKILL.md`), y el script recibe `--routing cookie|url`; sin ese flag en una app Next, `init` se niega con un mensaje que pide elegir (no asume).
- **`proxy.ts` no importa `config.ts`** (Next no lo permite por `next/root-params`): la lista se escribe literal y `sync` la mantiene.
- **Sin mover archivos**: reestructurar `app/` a `app/[lang]` es del usuario; `init` da los pasos exactos.
- **Apps**: `resolveApp` de `haui-config.mjs`; los diccionarios, `generated.ts` y el lock son de cada app (`.haui-deck/i18n/` vive junto a la config de la raíz con un subdirectorio por app en Turborepo).
