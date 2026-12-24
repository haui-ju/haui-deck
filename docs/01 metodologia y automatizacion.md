# Metodología de Trabajo por Área

Cómo se organizó el proyecto en 5 áreas, cómo se pasan el trabajo entre sí, y cómo se usa IA (Claude/Cursor + OpenSpec) en cada una.

## 1. Las 5 áreas, y de dónde sale cada una (no son invención, son los equipos reales del Plan de Trabajo)

| # | Área | Equipo real (Plan de Trabajo) | Fases del Pliego que cubre | Qué entrega al final |
|---|---|---|---|---|
| 02 | Datos | Ingeniería de Datos | F1 (relevamiento, calidad), F2 (EDA) | Dataset limpio, documentado y versionado |
| 03 | Modelos IA | Ciencia de Datos / Modelamiento | F2 (Challenge de Algoritmos), F3, F5, F8 | Modelo entrenado, validado y certificado |
| 04 | Backend | Ingeniería de Plataforma (código) | F2 (arquitectura), F3, F4, F6 | Motor de reglas + APIs + integraciones funcionando |
| 05 | Frontend | Desarrollo | F3, F4, F5 | App web y app móvil operativas |
| 06 | DevOps / Infra | Ingeniería de Plataforma (infra) | Numerales II.C a II.E del Pliego | Servidores, red y seguridad listos |

Backend e Infraestructura vienen del mismo equipo en el Plan de Trabajo ("Ingeniería de Plataforma"), pero se separan acá porque un agente de IA puede trabajar de forma muy distinta en cada una: en Backend puede escribir y probar código de punta a punta; en Infraestructura on-premise del Banco, no — el propio Pliego (numeral II.E) dice que el proveedor **no puede** tomar control operativo de esa infraestructura, tiene que quedar siempre en manos del Banco.

## 2. Cómo se pasan el trabajo entre áreas

```mermaid
flowchart LR
    Datos["02 Datos"] -->|dataset limpio y documentado| Modelos["03 Modelos IA"]
    Modelos -->|modelo entrenado + contrato de API| Backend["04 Backend"]
    Backend -->|APIs listas para consumir| Frontend["05 Frontend"]
    Infra["06 DevOps / Infra"] -.sostiene a las 4.-> Datos
    Infra -.-> Modelos
    Infra -.-> Backend
    Infra -.-> Frontend
```

Cada flecha sólida es una **entrega concreta** entre áreas — no una reunión, un archivo con nombre y versión. Eso es justamente lo que permite que un agente en el área siguiente pueda revisar automáticamente si lo que le llegó cumple lo pactado.

## 3. El patrón que se repite en las 5 áreas

En cada área el trabajo sigue el mismo orden:

1. **Se escribe la spec** — qué tiene que pasar, antes de construir nada.
2. **Se construye** — código, dataset, modelo o pantalla.
3. **Se verifica** — se compara lo construido contra la spec.
4. **Se documenta** — porque el Pliego pide entregables verificables en cada fase, no solo que "funcione".

Lo que cambia de un área a otra es **el paso 3 (verificar)**: verificar un endpoint es distinto a verificar un modelo, y eso es lo que explica la tabla siguiente.

## 4. Dónde OpenSpec alcanza solo, y dónde necesita algo extra

Aclaración importante: **OpenSpec se usa en las 5 áreas, incluyendo Frontend y Backend, para especificar comportamiento** (qué hace un endpoint, qué hace un formulario, qué valida, a qué llama, qué permisos aplica). Eso no cambia entre áreas. Lo que cambia es si **especificar el comportamiento alcanza para terminar el trabajo**, o si además hace falta otra cosa que una spec de texto no puede resolver.

| Área | ¿Se usa OpenSpec? | ¿Alcanza solo con la spec? | Qué le falta |
|---|---|---|---|
| **Backend** | Sí, para todo (contratos de API, reglas de negocio) | **Sí**, casi al 100% | Nada extra — es puro comportamiento verificable |
| **Frontend** | Sí, para todo el comportamiento (campos, validaciones, llamadas a API, permisos por rol) | **No**, para la parte visual | Un skill de diseño (guía de estilo) — "que se vea bien y consistente" no se puede escribir como regla lógica |
| **Datos** | Sí, para el esquema y las reglas de calidad | **No**, para saber si el dato real las cumple | Un agente que corre el dato real contra la spec (perfilado automático) |
| **Modelos IA** | Sí, para el contrato de la API que expone el modelo | **No**, para saber si el modelo es bueno | Entrenar, medir (Gini/KS/AUC) y comparar contra un umbral definido de antemano |
| **DevOps / Infra** | Sí, para infraestructura-como-código (qué servidores, qué red hace falta) | **No**, para aplicarlo en el ambiente real del Banco | Una persona del Banco ejecuta el cambio final; el agente solo prepara el plan/documento |

En corto: la spec resuelve la ambigüedad de "qué hay que hacer" en las 5 áreas por igual. Lo que varía es si el resultado final se puede confirmar solo leyendo la spec, o si hace falta además *medir algo* (Datos, Modelos), *mirarlo* (Frontend), o *tener acceso a un sistema que un agente no debería tocar* (Infra).

## 5. Reglas comunes a las 5 áreas

- **Ambientes**: el Pliego (numeral II.E) habilita Desarrollo y Producción, con QA incorporado (aclarado en la Reunión de Aclaración). Toda spec debe decir para qué ambiente aplica.
- **Carpetas de specs separadas por área**: `openspec/specs/datos/`, `openspec/specs/modelos/`, `openspec/specs/backend/`, `openspec/specs/frontend/`, `openspec/specs/infra/` — para que un cambio en una no se mezcle con el diff de otra.
- **Cada entrega entre áreas es también una spec** (el "contrato de hand-off"), no un acuerdo verbal — así el área que recibe puede validar automáticamente con su propio agente si lo que le llegó cumple lo pactado.
- **Todo entregable documental que pide el Pliego** (informes, manuales, checklists) sale como resultado de algún paso concreto de los documentos 02 a 06 — no se arma aparte al final.

## 6. Índice de documentos

- `00_Resumen_del_Proyecto.md` — qué se construye, en simple.
- `02_Datos_Gobierno_y_Calidad.md`
- `03_Modelos_IA_Credit_Scoring.md`
- `04_Backend_Motor_Decision_MLOps.md`
- `05_Frontend_Web_Movil.md`
- `06_DevOps_Infraestructura_Seguridad.md`