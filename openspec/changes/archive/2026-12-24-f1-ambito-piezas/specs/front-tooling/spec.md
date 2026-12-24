## ADDED Requirements

### Requirement: Capa de hooks globales
El test de arquitectura SHALL tratar `src/hooks/` como la capa `hooks`, que puede importar de `hooks`, `lib` y `store`; los componentes y las vistas pueden importar de ella.

#### Scenario: Hook global importa de core
- **WHEN** un archivo de `src/hooks/` importa de `core`
- **THEN** el test falla indicando que `hooks` no puede importar de `core`

### Requirement: Tamaño de carpetas
El test SHALL fallar si una carpeta de código tiene más de 10 elementos directos (configurable con `ARCH_MAX_ENTRIES`), sin contar `index`, tests, `*.type.ts`, `*.keys.ts` ni la carpeta `core/`.

#### Scenario: Once componentes en una carpeta
- **WHEN** `views/c/` tiene 11 archivos de código
- **THEN** el test falla indicando agrupar por tema o mover cada pieza a su ámbito

### Requirement: Reglas de bloque
El test SHALL fallar si un bloque contiene `components/` o `blocks/`, o si un archivo de fuera del componente dueño importa uno de sus bloques.

#### Scenario: Bloque usado por un hermano
- **WHEN** `HeadA` importa un bloque de `MainA/blocks/`
- **THEN** el test falla indicando subirlo como componente

### Requirement: Ubicación en el ancestro común más bajo
El test SHALL fallar si una entrada de `hooks/`, `lib/`, `store/` o `common/` la usa una sola parte del ámbito que la contiene (la señala y sugiere su destino), o si la usa código de fuera de ese ámbito.

#### Scenario: Hook de vista con un solo consumidor
- **WHEN** `views/users/hooks/useUsersView.ts` solo lo usa `MainContentUsers`
- **THEN** el test falla sugiriendo `views/users/components/MainContentUsers/hooks/`

#### Scenario: Hook compartido por dos secciones
- **WHEN** `views/a/hooks/useShared.ts` lo usan `HeadA` y `MainA`
- **THEN** el test no reporta violación
