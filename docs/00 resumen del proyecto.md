# Resumen del Proyecto — Qué se está construyendo para Banco Unión

Todo lo que dice este documento sale del Pliego (BUSA/ON/IP/040/2026/1C), del Plan de Trabajo Inicial y del Formulario 4 adjudicado. Nada está inventado — donde algo todavía no está confirmado por el Banco, lo digo explícitamente.

## En una frase

Bluepoint AI va a construir un **sistema que decide qué tan riesgoso es un cliente antes de darle un crédito**, para 3 tipos de crédito distintos, y se lo va a instalar al Banco en sus propios servidores (no en la nube de Bluepoint).

## Los datos del contrato, a mano

| Dato | Valor |
|---|---|
| Cliente | Banco Unión S.A. |
| Proceso | BUSA/ON/IP/040/2026/1C — Primera Convocatoria |
| Proveedor adjudicado | Bluepoint AI S.A.C.S. |
| Nota de adjudicación | CA/NAC/GG/SGNA/JNC/00408/2026 (26/08/2026) |
| Duración total | 52 semanas (12 meses) = 44 semanas de implementación + 8 de soporte |
| Dónde corre | On-premise, en servidores del Banco (numeral II.E del Pliego) |
| Quién lo usa | ~2.000 funcionarios a nivel nacional |

## ¿Qué es "Credit Scoring", en simple?

Es una máquina que recibe los datos de una persona (sueldo, deudas, sector económico, historial) y devuelve tres cosas:

1. Un **número** (el score).
2. Una **categoría de riesgo** (ej. bajo / medio / alto — esto se llama "banding").
3. Una **explicación** de por qué salió ese número (qué variables lo subieron o bajaron).

Ese resultado no reemplaza al analista de crédito — se suma al motor de reglas del Banco (límites, tasas, plazos) para armar la decisión final. Y esa decisión sigue pasando por control dual: un analista propone, un supervisor aprueba.

## No es 1 sistema — son 3, que comparten la misma plataforma

| Flujo de crédito | Se segmenta por | Ejemplo concreto |
|---|---|---|
| **Consumo** | Tipo de ingreso | Dependiente (asalariado) vs. Independiente |
| **Microcrédito** | Sector económico | Producción (agro, ganadería, manufactura), Comercio, Servicios |
| **Vivienda (hipotecario)** | Perfil ocupacional | Dependiente vs. Independiente |

Cada flujo tiene su propio modelo entrenado y su propio motor de reglas — pero los 3 comparten la misma app web, la misma app móvil y la misma infraestructura. Por eso el proyecto se construye una sola vez la arquitectura, y después se "clona" el ciclo de modelado para cada flujo (ver el cronograma más abajo).

## Cómo se conecta todo (arquitectura en un diagrama)

```mermaid
flowchart LR
    A[Core Bancario] --> D[Datos limpios y validados]
    B[DWH corporativo] --> D
    C[Buro de Credito] --> D
    D --> E[Modelo entrenado - por flujo y segmento]
    E --> F[Motor de reglas de negocio]
    F --> G[API de Scoring]
    G --> H[App Web]
    G --> I[App Movil]
    H --> J[Decision: analista propone / supervisor aprueba]
    I --> J
    J --> A
```

Lo que entra por la izquierda son las fuentes de datos reales del Banco. Lo que sale por la derecha es la decisión, que vuelve a quedar registrada en el Core Bancario para trazabilidad.

## Las 8 fases y cuánto dura cada una

```mermaid
gantt
    title Cronograma de referencia - 52 semanas (fecha de inicio ilustrativa, se confirma en Fase 1)
    dateFormat  YYYY-MM-DD
    section Transversal (los 3 flujos)
    F1 Relevamiento funcional          :f1, 2026-10-01, 28d
    F2 Arquitectura, EDA y diseño      :f2, after f1, 42d
    section Ciclo 1 - Consumo
    F3-F6 Consumo                      :f3c, after f2, 91d
    section Ciclo 2 - Microempresa
    F3-F6 Microempresa                 :f3m, after f3c, 70d
    section Ciclo 3 - Vivienda
    F3-F6 Vivienda Hipotecaria         :f3v, after f3m, 70d
    section Cierre
    F7 Cierre y documentacion          :f7, after f3v, 7d
    F8 Soporte post-implementacion     :f8, after f7, 56d
```

> La fecha de inicio (2026-10-01) es solo ilustrativa para que el diagrama se vea en escala real de semanas — el Plan de Trabajo aclara que el cronograma exacto se confirma con el Banco dentro de los 15 días hábiles posteriores a la adjudicación.

| Fase | Qué se hace | Duración |
|---|---|---|
| F1 | Relevamiento funcional y políticas (los 3 flujos a la vez) | 4 sem |
| F2 | Arquitectura técnica + EDA + Challenge de Algoritmos | 6 sem |
| F3–F6 · Consumo | Construir, probar y poner en producción el 1er flujo | 13 sem |
| F3–F6 · Microempresa | Repetir el ciclo, más rápido porque ya existe la base | 10 sem |
| F3–F6 · Vivienda | Repetir el ciclo, más rápido porque ya existe la base | 10 sem |
| F7 | Cierre y documentación final de los 3 flujos | 1 sem |
| F8 | Soporte y monitoreo post-implementación | 8 sem |

Por qué el 2do y 3er flujo tardan menos (10 sem vs. 13 sem): no se repite el trabajo de arquitectura, motor de reglas base ni plataforma web/móvil — eso ya se construyó y validó con el primer flujo. Lo que sí se repite completo es el entrenamiento, validación y calibración del modelo específico de cada segmento.

## Cuándo cobra Bluepoint (los 3 hitos de pago)

| Hito | Qué lo dispara | % del contrato |
|---|---|---|
| Hito 1 | Fase 1 completa y aprobada (informe de diagnóstico) | 40% |
| Hito 2 | El **segundo** modelo de scoring queda certificado y aprobado por el Banco (Fases 3–6 del segundo flujo, sea cual sea el orden final) | 40% |
| Hito 3 | Fases 6 a 8: producción de los 3 flujos + cierre + soporte | 20% |

## Un punto importante que todavía no está 100% cerrado: el orden de los flujos

El plan usa como supuesto de trabajo el orden **Consumo → Microempresa → Vivienda**, porque así se conversó preliminarmente con Riesgo de Crédito del Banco. Pero el Pliego (numeral IV.A.2) dice explícitamente que el orden final lo decide el Banco, y se confirma recién en la Fase 1. Si el Banco cambia el orden, el cronograma se reordena, pero la duración total y los 3 hitos de pago no cambian de estructura — el Hito 2 sigue disparándose con el segundo modelo que resulte, sea cual sea.

## Qué exige el Banco del producto final (resumen literal del alcance del Pliego)

- Score numérico + probabilidad de incumplimiento + categoría de riesgo (banding), por cada uno de los 3 flujos y sus segmentos.
- Motor de reglas de negocio que combine el score con condiciones crediticias (límites, tasas, plazos, garantías).
- App web y app móvil para que los funcionarios consulten y gestionen esto.
- Explicabilidad: por qué el modelo dio ese resultado (variable por variable).
- Trazabilidad completa: quién solicitó, quién aprobó, cuándo, con qué variables — todo auditable.
- Seguridad bancaria: roles diferenciados (RBAC), Directorio Activo, cifrado en reposo y en tránsito.
- Todo corriendo dentro de los servidores del Banco, sin depender de infraestructura externa de Bluepoint.
- Monitoreo continuo del modelo una vez en producción, con criterio definido de cuándo reentrenarlo.

## Qué NO es este proyecto (para evitar mal-entendidos comunes)

- **No es un proyecto en la nube.** Todo corre on-premise, dentro de la infraestructura del Banco.
- **No reemplaza al analista.** El score es un insumo para la decisión, que sigue pasando por control dual (analista + supervisor).
- **No es "un modelo".** Son 3 modelos independientes (uno por flujo), y dentro de cada uno hay sub-segmentos con su propio comportamiento.
- **No termina al desplegar.** El monitoreo y la posible recalibración del modelo son parte del alcance permanente, no solo de las 8 semanas de soporte contractual.

## Dónde seguir leyendo

- `01_Metodologia_y_Automatizacion.md` — cómo se organizó el trabajo en 5 áreas y cómo se usa IA (Claude/Cursor + OpenSpec) en cada una.
- `02` a `06` — el flujo paso a paso de cada área: Datos, Modelos IA, Backend, Frontend, DevOps/Infraestructura.