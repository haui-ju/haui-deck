# 02 — Datos: Ingeniería de Datos y Gobierno de Datos

Cubre la Fase 1 (relevamiento y calidad) y la mitad "de datos" de la Fase 2 (EDA) del Plan de Trabajo.

## El flujo, de un vistazo

```mermaid
flowchart TD
    P0["Paso 0: Mapear las fuentes"] --> P1["Paso 1: Definir el esquema y las reglas"]
    P1 --> P2["Paso 2: Traer los datos"]
    P2 --> P3["Paso 3: Revisar calidad"]
    P3 --> P4["Paso 4: Limpiar"]
    P4 --> P5["Paso 5: Analizar - EDA"]
    P5 --> P6["Paso 6: Elegir variables y segmentos"]
    P6 --> P7["Paso 7: Entregar dataset a Modelos"]
    P7 --> P8["Paso 8: Vigilar en produccion"]
```

## Paso 0 — Mapear las fuentes

**Qué se hace en concreto:** te sentás con el Banco y armás una lista de las 3 fuentes (Core Bancario, DWH, Buró de Crédito), y por cada una anotás: qué campos tiene, cada cuánto se actualiza, y si el Banco garantiza que va a seguir existiendo en producción a futuro.

**Ejemplo en este proyecto:** el Core Bancario da datos transaccionales y de cliente en tiempo real; el DWH da históricos consolidados; el Buró de Crédito da comportamiento crediticio externo, y hay que confirmar cada cuánto se actualiza ese buró (¿diario? ¿mensual?) porque de eso depende qué tan "fresco" puede estar el score.

| Con IA | Manual |
|---|---|
| Redactar el mapa de fuentes en formato tabla a partir de la entrevista | Confirmar con el Banco la disponibilidad futura real de cada fuente |

## Paso 1 — Definir el esquema y las reglas de calidad (la spec)

**Qué se hace en concreto:** por cada campo importante (sueldo, edad, sector económico, historial de pagos) escribís: tipo de dato, rango válido, si acepta nulos. Esto se guarda como un archivo de spec, uno por fuente.

**Ejemplo de cómo se ve esto en la práctica** (`openspec/specs/datos/esquema-core-bancario.md`):

```
Campo: edad
Tipo: entero
Rango válido: 18 a 100
Nulos permitidos: no

Campo: sueldo_mensual
Tipo: decimal
Rango válido: mayor a 0
Nulos permitidos: sí, si tipo_ingreso = independiente
```

| Con IA | Manual |
|---|---|
| El agente arma el primer borrador de esta spec mirando una muestra de la fuente real (vía conexión de solo lectura) | Una persona del Banco valida que las reglas reflejan la realidad del negocio |

## Paso 2 — Traer los datos (ingesta)

**Qué se hace en concreto:** se construye el proceso automático que copia los datos desde las fuentes hacia el ambiente de Desarrollo, respetando el esquema del Paso 1.

| Con IA | Manual |
|---|---|
| El agente escribe el pipeline de extracción y un test que revisa que lo que llega cumple el esquema declarado | Nada — este paso es delegable casi por completo si el esquema ya está fijo |

## Paso 3 — Revisar calidad (perfilado)

**Qué se hace en concreto:** corrés el dato real contra las reglas del Paso 1 y contás cuántos nulos hay, cuántos valores fuera de rango, cuántos duplicados.

**Ejemplo real:** en la muestra de Microcrédito aparecen edades de "300 años" o sueldos en "25 años" en vez de un número — eso lo detecta el perfilado, no la spec por sí sola (la spec solo dice cuál es la regla, no si se cumple).

| Con IA | Manual |
|---|---|
| Un agente corre el perfilado automático cada vez que llega un corte nuevo de datos y genera el reporte de calidad | Revisar el reporte y decidir qué hacer con los casos raros que no tienen una regla clara todavía |

## Paso 4 — Limpiar

**Qué se hace en concreto:** aplicás la corrección a lo que detectó el Paso 3 — completar un nulo con un valor razonable, corregir un tipeo, descartar una fila si el dato es irrecuperable. Cada regla de limpieza se escribe primero como decisión de negocio, no se improvisa al codear.

**Ejemplo real:** "si el sueldo es nulo y la persona es independiente, se completa con la mediana de sueldo de su mismo sector económico" — esto es una regla que decide Riesgo, no el agente.

| Con IA | Manual |
|---|---|
| El agente implementa la regla de limpieza ya decidida | Decidir la regla en sí (afecta directamente el resultado del modelo y queda trazada para auditoría) |

## Paso 5 — Analizar (EDA)

**Qué se hace en concreto:** con los datos ya limpios, mirás distribuciones, correlaciones y qué tan "separadas" están las variables entre buenos y malos pagadores, por segmento.

**Entrega:** el Informe de EDA — documento independiente del Informe de Challenge de Algoritmos (ese lo arma el área de Modelos con estos mismos datos).

| Con IA | Manual |
|---|---|
| El agente genera el reporte de EDA completo (gráficos, tablas, correlaciones) | Riesgo revisa que ninguna variable "prometedora" sea en realidad un proxy indebido de algo sensible |

## Paso 6 — Elegir variables y confirmar segmentos

**Qué se hace en concreto:** de todo lo que salió del EDA, armás la lista final de variables candidatas por flujo, y confirmás la segmentación mínima: Microcrédito por sector (Producción/Comercio/Servicios), Consumo por tipo de ingreso, Vivienda por perfil ocupacional.

| Con IA | Manual |
|---|---|
| El agente arma el primer borrador del listado ordenado por relevancia | La decisión final de qué entra la valida Riesgo de Crédito del Banco |

## Paso 7 — Entregar el dataset a Modelos

**Qué se hace en concreto:** congelás una versión del dataset (con fecha y número de versión) y escribís el "contrato de entrega": exactamente qué columnas, qué formato, qué reglas ya se aplicaron.

**Ejemplo:** `dataset_consumo_v3_2027-01-15.parquet` + spec `contrato-dataset-modelado-consumo.md` que dice qué contiene esa versión.

| Con IA | Manual |
|---|---|
| El agente de Modelos valida automáticamente, antes de entrenar, que el dataset recibido cumple el contrato pactado | Nada — justamente esto es lo que evita que alguien tenga que revisarlo a mano cada vez |
0
## Paso 8 — Vigilar en producción

**Qué se hace en concreto:** una vez el sistema está en producción (Fase 8), seguís corriendo el mismo perfilado del Paso 3 de forma periódica, para detectar si las fuentes cambiaron o si una variable se movió de forma rara.

| Con IA | Manual |
|---|---|
| El mismo agente/skill de perfilado corre de forma programada y avisa si algo sale de rango | Revisar y actuar cuando salta una alerta |

## Lo que se rompe si esto se hace mal

- Si nadie decide cómo tratar los nulos y lo hace el agente "a su criterio", esa decisión queda escondida y afecta el modelo sin que se note.
- Si el dataset que recibe Modelos no tiene versión, un cambio silencioso en el dato de origen invalida resultados anteriores sin que nadie se dé cuenta hasta mucho después.