# El diccionario de la vista

El `dictionary.ts` del core es el vocabulario del backend: valores y traducción hacia y desde él, sin nada de UI. Lo que es de la pantalla (icono, color, etiqueta) va en un diccionario de la vista, que se construye **sobre** el del core:

```tsx
// views/plants/dictionary.tsx
import { PLANT_STATUS, type PlantStatus } from '@core/config/company/v2/plants';

export const PLANT_STATUS_VIEW = {
  [PLANT_STATUS.active]:      { icon: CheckIcon,  i18nLabel: 'plants.status.active',      tone: 'success' },
  [PLANT_STATUS.inactive]:    { icon: PauseIcon,  i18nLabel: 'plants.status.inactive',    tone: 'neutral' },
  [PLANT_STATUS.maintenance]: { icon: WrenchIcon, i18nLabel: 'plants.status.maintenance', tone: 'warning' },
  [PLANT_STATUS.unknown]:     { icon: HelpIcon,   i18nLabel: 'plants.status.unknown',     tone: 'neutral' },
} satisfies Record<PlantStatus, StatusView>;

// uso: t(PLANT_STATUS_VIEW[plant.status].i18nLabel)
```

- La clave es el valor del front (`PLANT_STATUS`), nunca el del backend: el `1|2|3` ya quedó traducido en el core.
- `satisfies Record<PlantStatus, …>`: si el core agrega un valor y la vista no lo cubre, no compila.
- La dirección es una sola: la vista importa del core; el core no sabe que existe la vista.
- Es **opcional**: si la vista solo necesita el valor, usa `PLANT_STATUS` directo. Se crea cuando hay algo de UI que colgarle.
- Todo campo traducible lleva el prefijo `i18n` (`i18nLabel`, `i18nDescription`…) y su valor es una clave que se pasa por `t()`; lo que no lleva prefijo es dato de UI (`icon`, `tone`).
- **Solo un `dictionary` por página o vista**, junto a ella (`views/plants/dictionary.tsx`): todos los mapeos de esa vista (`PLANT_STATUS_VIEW`, `PLANT_TYPE_VIEW`…) viven en ese único archivo. Si dos vistas comparten un mapeo, sube al `dictionary` de la vista que las contiene. Es `.tsx` solo si lleva JSX.
- Lo genera una skill de la familia de vistas (`deck-front-view-dictionary`), no una del core.

