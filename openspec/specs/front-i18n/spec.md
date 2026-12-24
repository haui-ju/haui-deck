# front-i18n Specification

## Purpose

Mantener el i18n opcional de un proyecto: validar su configuración, instalar la librería y el hook, y generar los demás idiomas a partir del principal (F2.11, F2.12).

## Requirements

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

### Requirement: Cambio de idioma sin parpadeo
`I18n.setLocale` SHALL cargar el idioma nuevo en todos los diccionarios registrados antes de cambiar el idioma activo y notificar, y SHALL descartar una petición anterior si llega otra antes de terminar; un fallo de carga MUST NOT impedir el cambio.

#### Scenario: Carga pendiente
- **WHEN** se pide `en` y su diccionario aún no terminó de cargar
- **THEN** `getLocale()` sigue devolviendo el idioma anterior hasta que termine

#### Scenario: Dos peticiones seguidas
- **WHEN** se piden `en` y luego `es` sin esperar
- **THEN** el idioma final es `es`

### Requirement: Arranque en el idioma guardado
`I18n.ready()` SHALL cargar el idioma activo en los diccionarios registrados para poder esperarlo antes del primer render.

#### Scenario: Idioma guardado distinto del principal
- **WHEN** el idioma guardado es `en` y `main.tsx` espera `I18n.ready()`
- **THEN** la primera pintura ya está en inglés

### Requirement: Persistencia del idioma
El idioma activo SHALL guardarse con un store de zustand con `persist` bajo la clave `locale`, recuperarse al arrancar solo si pertenece a `LOCALES`, leerse fuera de React con `I18n.getLocale()` y usar un respaldo en memoria cuando no hay `localStorage`.

#### Scenario: Recarga
- **WHEN** el usuario elige `en` y recarga la página
- **THEN** la aplicación arranca en inglés

#### Scenario: Valor guardado que ya no existe
- **WHEN** el valor guardado es un idioma que no está en `LOCALES`
- **THEN** se usa el idioma principal

#### Scenario: Sin localStorage
- **WHEN** se ejecuta en un entorno sin `localStorage`
- **THEN** la librería funciona con almacenamiento en memoria y sin errores

### Requirement: Dependencias declaradas
`install` SHALL devolver en `missing` las dependencias (`zustand`, `react`) que `package.json` no declara.

#### Scenario: Proyecto sin zustand
- **WHEN** `package.json` no declara `zustand`
- **THEN** `missing` incluye `zustand`

### Requirement: Variables con renderer
`t.rich(clave, datos, renderers)` SHALL devolver un nodo de React con cada `{variable}` mostrada por su renderer, llamado una vez por cada aparición con el texto de la variable, e insertar como texto las variables sin renderer; los renderers MUST estar tipados solo para variables del texto, y funcionar también con selección y reglas numéricas (`value`).

#### Scenario: Variable repetida
- **WHEN** `welcome` es `Hola {name}, {name}` y el renderer de `name` envuelve el valor en `<strong>`
- **THEN** ambas apariciones se muestran en negrita

#### Scenario: Sin renderer
- **WHEN** no se pasa renderer para `name`
- **THEN** se inserta como texto

#### Scenario: Renderer de otra variable
- **WHEN** se pasa un renderer para `nombre` y el texto solo tiene `{name}`
- **THEN** TypeScript no compila

### Requirement: Partes del texto
`I18n.parts` SHALL devolver el texto resuelto partido en trozos de texto y variables `{ name, value }`, o la clave si no existe.

#### Scenario: Regla numérica
- **WHEN** `items` con 7 resuelve a `{value} productos`
- **THEN** `parts` devuelve `[{ name: 'value', value: '7' }, ' productos']`

### Requirement: Idioma inicial del navegador
Con `detect` activo, sin idioma guardado, el idioma inicial SHALL ser el primero de `navigator.languages` que coincida con `locales` (exacto o por idioma, p. ej. `pt` para `pt-BR`) y, si ninguno coincide o `detect` es `false`, el principal; un idioma guardado MUST mandar siempre.

#### Scenario: Navegador en inglés
- **WHEN** `navigator.languages` es `["en-US"]`, `locales` incluye `en` y no hay idioma guardado
- **THEN** el idioma inicial es `en`

#### Scenario: Idioma sin traducción
- **WHEN** el navegador está en `fr-FR` y `locales` no incluye `fr`
- **THEN** el idioma inicial es el principal

#### Scenario: Elección previa
- **WHEN** el usuario eligió `es` y el navegador está en `en-US`
- **THEN** la aplicación arranca en `es`

### Requirement: Atributo lang del documento
Con `htmlLang` activo, `document.documentElement.lang` SHALL igualar el idioma activo al arrancar y tras cada cambio; sin `document` no hace nada.

#### Scenario: Cambio de idioma
- **WHEN** el usuario cambia a `en`
- **THEN** `<html lang>` vale `en`

### Requirement: Claves de configuración booleanas
`libs.i18n.detect` y `libs.i18n.htmlLang` SHALL valer `true` por defecto, MUST ser booleanas si se declaran y `install` SHALL escribirlas como `DETECT` y `HTML_LANG` en `lib/i18n/locales.ts`.

#### Scenario: Valor no booleano
- **WHEN** `detect` vale `"si"`
- **THEN** la validación falla con «detect debe ser true o false» y no se escribe nada
