## ADDED Requirements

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
