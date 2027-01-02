## ADDED Requirements

### Requirement: Ráfaga alternada entre pestañas en modo cookie
En modo cookie de Next con `broadcast`, una ráfaga de elecciones alternadas en una pestaña (`en, es, en, es, en`) SHALL dejar todas las pestañas, su selector y la cookie en el último idioma. Un mensaje del canal MUST compararse con el idioma al que va la página (la última elección o el último mensaje adoptado, mientras no se pinte) y no solo con el pintado; `reconcile` MUST NOT adoptar la cookie ni reescribirla mientras la página va hacia un idioma elegido que aún no pinta.

#### Scenario: mensajes intermedios tras repintar
- **WHEN** otra pestaña publica `en`, esta repinta en `en` y luego llegan `es` y `en`
- **THEN** se adopta `en`, `es` y `en` en ese orden y la pestaña termina en `en`

#### Scenario: reconcile durante el tránsito
- **WHEN** el usuario eligió `en`, la página aún pinta `es` y corre `reconcile`
- **THEN** no se adopta ningún idioma ni cambia el contador de elecciones

#### Scenario: ráfaga en el navegador
- **WHEN** la pestaña A selecciona `en, es, en, es, en` sin esperas con otra pestaña B abierta
- **THEN** A y B muestran `en`, `<html lang>` es `en`, ambos selectores valen `en` y la cookie vale `en`
