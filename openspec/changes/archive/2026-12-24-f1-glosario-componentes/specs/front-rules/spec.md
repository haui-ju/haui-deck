## ADDED Requirements

### Requirement: Contrato de caja negra
La regla de arquitectura SHALL establecer que todo componente es una caja negra: el padre solo conoce sus props y lo que pinta o devuelve por callbacks, sin depender de los hooks, queries o store internos del componente.

#### Scenario: Componente con query interna
- **WHEN** un componente usa una query internamente
- **THEN** el padre solo le pasa las props de su contrato y no reproduce esa query

### Requirement: Glosario de tipos de componente
La regla SHALL definir cinco tipos —genérico, de app, común, de vista y de sección— con su ubicación, dónde se usan y qué pueden conocer, y SHALL indicar cuándo un componente sube o baja de tipo.

#### Scenario: Componente usado por dos secciones
- **WHEN** un componente de sección pasa a usarlo una segunda sección de la misma vista
- **THEN** la regla indica moverlo a `views/<feature>/components/common/`

#### Scenario: Componente usado por dos vistas que conoce la app
- **WHEN** un componente común pasa a usarlo una segunda vista y usa `core` o un store
- **THEN** la regla indica moverlo a `components/app/`
