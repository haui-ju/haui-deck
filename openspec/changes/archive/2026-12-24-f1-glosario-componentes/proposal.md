## Why

La regla de arquitectura describía dónde vive un componente pero no nombraba los tipos ni el contrato común. Al validar `architecture.md` apareció la pregunta de qué es un componente normal, global o común, y que todo componente es una caja negra.

## What Changes

- Contrato general: todo componente es una caja negra; el padre solo conoce props de entrada y lo que pinta o devuelve por callbacks.
- Glosario de 5 tipos: genérico, de app, común, de vista y de sección, con dónde viven, dónde se usan y qué pueden conocer.
- Regla de ascenso y descenso entre tipos según dónde se usan (sección → común → app/genérico).
- La «prueba de caja negra» de `common/` pasa a «prueba de `common/`» y exige 2 o más secciones.

## Features

Implementa F1.2 (MVP1, ajuste posterior al cierre).

## Out of scope

- Comprobar con el test de arquitectura los tipos distintos de app (común, de vista, de sección); queda en el backlog.
