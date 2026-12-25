## ADDED Requirements

### Requirement: Ubicación de los diccionarios
Un `i18n/` SHALL existir solo en `src/` (componente raíz), en una vista (`views/<feature>/` o `views/<dominio>/<feature>/`), en un componente de app (`components/app/<Nombre>/`) o en un componente común (`views/…/components/common/<Nombre>/`); el test `i18n-scope` MUST fallar si aparece en otro lugar y omitirse sin `libs.i18n`.

#### Scenario: Diccionario dentro de una sección
- **WHEN** existe `views/users/components/HeaderUsers/i18n/index.ts`
- **THEN** el test falla indicando que el diccionario va en la vista

#### Scenario: Ubicaciones válidas
- **WHEN** existen `views/billing/invoices/i18n/`, `components/app/Card/i18n/` y `views/users/components/common/Price/i18n/`
- **THEN** el test no reporta nada

### Requirement: Lock sin ámbitos eliminados
`apply` SHALL eliminar del lock los ámbitos cuyo archivo del idioma principal ya no existe.

#### Scenario: Diccionario movido
- **WHEN** un diccionario de sección se reemplaza por uno de vista
- **THEN** tras `apply` el lock solo contiene los ámbitos vigentes
