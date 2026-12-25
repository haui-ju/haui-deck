## MODIFIED Requirements

### Requirement: Ubicación de los diccionarios
Un `i18n/` SHALL existir solo en `src/` (componente raíz), en una vista (una carpeta de `views/` con `index.tsx` a cualquier nivel, hasta 4, con o sin dominio y con vistas hijas), en un componente de app (`components/app/<Nombre>/`) o en un componente común (`views/…/components/common/<Nombre>/`); el test `i18n-scope` MUST fallar si aparece en otro lugar, incluida una carpeta de `views/` sin `index.tsx`, y omitirse sin `libs.i18n`.

#### Scenario: Diccionario dentro de una sección
- **WHEN** existe `views/users/components/HeaderUsers/i18n/index.ts`
- **THEN** el test falla indicando que el diccionario va en la vista

#### Scenario: Ubicaciones válidas
- **WHEN** existen `views/billing/invoices/detail/lines/i18n/`, `components/app/Card/i18n/` y `views/users/components/common/Price/i18n/`
- **THEN** el test no reporta nada

#### Scenario: Carpeta que solo agrupa
- **WHEN** existe `views/billing/i18n/index.ts` y `views/billing/` no tiene `index.tsx`
- **THEN** el test falla
