# domain-doc Specification

## Purpose

Documentar una vista o un recurso de core en `DOMAIN.md` (F1.12).

## Requirements

### Requirement: Fusionar, no sobrescribir
La skill SHALL leer el `DOMAIN.md` existente completo y fusionarlo: corrige lo que el código contradice y conserva lo manual aún cierto.

#### Scenario: DOMAIN existente
- **WHEN** ya existe `DOMAIN.md` con una sección manual vigente
- **THEN** la sección se conserva en el resultado

### Requirement: Solo lo verificable
La skill MUST NOT inventar decisiones; un comportamiento sin fuente SHALL ir a «Preguntas abiertas».

#### Scenario: Comportamiento sin fuente
- **WHEN** el código hace algo raro y no hay change, commit ni explicación
- **THEN** se registra en «Preguntas abiertas» y no en «Decisiones»

### Requirement: Solo a pedido
La skill SHALL ejecutarse solo cuando el usuario lo pide; si detecta un `DOMAIN.md` desactualizado en otro trabajo, lo avisa en una línea sin reescribirlo.

#### Scenario: Modo audit
- **WHEN** el segundo argumento es `audit`
- **THEN** no edita archivos y lista los gaps con prioridad
