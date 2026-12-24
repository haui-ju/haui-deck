## ADDED Requirements

### Requirement: Validación previa del config
La skill SHALL validar `libs.i18n` antes de ejecutar cualquier comando y MUST detenerse sin escribir nada si hay un idioma inexistente, repetido o con región inexistente, si `main` no está en `locales` o si falta la clave.

#### Scenario: Idioma inexistente
- **WHEN** `locales` contiene `xx`
- **THEN** `check`, `status`, `apply` e `install` terminan con código 1, listan el error y no crean ni modifican archivos

#### Scenario: Idiomas válidos
- **WHEN** `locales` contiene `es`, `pt-BR` y `es-PE`
- **THEN** la validación pasa

### Requirement: Instalación de librería y hook
`install` SHALL copiar `lib/i18n` (clase, tipos y prueba) y `hooks/useT` si faltan, escribir `lib/i18n/locales.ts` desde el config y no sobrescribir archivos distintos salvo con `--force`.

#### Scenario: Archivo editado
- **WHEN** `src/hooks/useT.ts` fue editado
- **THEN** `install` lo marca `skipped` y `--force` lo marca `updated`

### Requirement: Regenerado incremental
La skill SHALL traducir solo las claves nuevas o cambiadas del idioma principal (hash por clave en `.haui-deck/i18n.lock.json`), eliminar las sobrantes y crear el archivo de cada idioma nuevo en cada ámbito, además de generar el `index.ts` del ámbito.

#### Scenario: Una clave cambia
- **WHEN** solo cambia `title` en el idioma principal
- **THEN** `status` lista únicamente `title` como pendiente y `apply` no modifica las demás traducciones

### Requirement: Validación de las traducciones
`apply` MUST rechazar, sin escribir nada, una traducción que pierda un `{valor}` del principal, cambie las reglas de una entrada o no cubra todas las claves pendientes.

#### Scenario: Valor perdido
- **WHEN** `welcome` en inglés omite `{name}`
- **THEN** `apply` falla indicando que debe conservar `{name}`

### Requirement: Correcciones a mano
Una traducción editada a mano SHALL conservarse y reportarse como `edited`; si además cambia la clave en el principal SHALL reportarse como conflicto y no sobrescribirse.

#### Scenario: Conflicto
- **WHEN** `en.title` fue corregido a mano y `es.title` cambió
- **THEN** `status` lista `title` en `conflicts` y `apply` conserva el valor corregido

### Requirement: Traducción en tiempo de ejecución
`I18n.translator` SHALL resolver texto, inserción de `{valores}` repetibles, selección por valor exacto con `other` y reglas numéricas (`=`, `<`, `<=`, `>`, `>=`) evaluadas de arriba hacia abajo con `{value}`, y devolver la clave si no existe.

#### Scenario: Regla numérica
- **WHEN** `items` define `=0`, `=1`, `<=10` y `>10`
- **THEN** `t('items', 12)` usa el texto de `>10` con `{value}` igual a 12
