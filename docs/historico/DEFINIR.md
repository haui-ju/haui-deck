> **Histórico, no vigente.** Describe ideas y un flujo anteriores (incluida la skill `project-init`, que no existe). El plan vigente es [`docs/ROADMAP.md`](../ROADMAP.md); lo aprovechable de aquí entra por ahí (F6.3).

Skill: project-init
Campo
Valor
Nombre skill
project-init

Ninguna otra skill corre sin que esta haya terminado con éxito. Crea el folder, el config.yaml base y define el modo de entrada (propose o idea).

1. Preguntas antes de proceder
¿Cuál es el nombre del folder?
Después de responder, normaliza el nombre a uno soportable: en kebab-case: minúsculas, guiones, sin espacios ni tildes.
¿Para qué área se quiere aplicar el proyecto?
Opcional. Por defecto: software/sistemas.
¿Se aplica a una empresa existente o es un proyecto independiente?
Si es empresa, pide el RUC (esto es obligatorio, se usa para buscar de mejor manera a la empresa), nombre (opcional, porque el RUC es lo más importante), sector (opcional, se puede buscar).
¿Que tipo de enfoque se usara en este proyecto?
(ideate) El agente propone tópicos para la elaboración de un tema central
(refine) EL usuario cuenta con una idea y parte en base a ella.
La opcion elegida se guarda en el config yaml: ideate o refine

2. Salidas (en orden de acciones)
Paso 0: Verificación de empresa
Quién: S, lanzado por O, antes de la salida 1. Aplica: solo si es empresa. Si es proyecto independiente, O omite el paso y lo registra en config.yaml (init-log).
Antes de buscar
O verifica que no exista ya workspace/[nombre_folder]/.
Si existe, O pregunta al usuario si se debe usar otro nombre. No sobrescribe nada.
Si el proyecto es un relacionado a una empresa y no se encuentra o no existe
O emite un ERROR y detiene toda la ejecución. No se avanza.
Si ya se creó el folder, config.yaml queda con status: failed y el motivo.
Si la empresa existe
Antes de continuar, O pregunta al usuario con este formato:
 ¿La empresa es [nombre], [rubro], [enlace a su web], [RUC]?
Si el usuario confirma: se guardan los datos en config.yaml y la ejecución continúa.
Si el usuario dice que no: O pide corregir nombre o datos y se repite la búsqueda una sola vez. Si vuelve a fallar, ERROR y se detiene (status: failed).
No se avanza a la salida 1 hasta que el usuario confirme.
Búsqueda (S)
Busca la empresa en internet con los datos proporcionados por el usuario (RUC, nombre o sector).
Reúne: Identificación (Datos de la empresa), Reseña histórica, misión, visión, valores, rubro, productos o servicios que brinda, sitio web y cualquier otra información pública relevante. En caso de no tener algun campo relevante, el agente propone uno centrado en los lineamientos de la empresa, pero agrega entre paréntesis (propuesto por el agente).
La informacion de la empresa se guarda en workspace/[nombre_folder]/company/profile.md
V verifica esas fuentes en segundo plano, igual que las demás. Registra las fuentes consultas para la elaboración del company-profile.md en un archivo fuente workspace/[nombre_folder]/company/trace.jsonl. Esto será útil para cuando se necesite citar algo referente a la empresa.
Notas
company/profile.md es contexto para las skills siguientes, para que los temas se alineen con la misión y visión de la empresa, en caso el proyecto se aplique a una empresa.

Salida 1: /config.yaml
Guarda estos campos:
Campo
Tipo
Notas
Nombre del folder
str


Área del proyecto
str
Por defecto: software / sistemas
Aplicable a una empresa
bool


Modo
propose | idea


Tópicos usados
str[]
Vacío; lo llena las siguientes skills
chosen-theme
str
Vacío; lo llena las siguientes skills
Fecha de creación
fecha


status
initialized | failed


skills-
executed
str[]
Lista de skills que se fueron ejecutando, no guardar un orden, pero siempre el primero deberia de ser: project-init

Bloque company (solo si es empresa):
Campo
Tipo
Nombre
str
Rubro
str
Enlace web
str (o "no encontrado")
RUC
str
Empresa confirmada por el usuario
bool
Ruta al perfil
workspace/[nombre_folder]/company/profile.md


Salida 2: Carpetas
Crea solo lo necesario para esta fase: workspace/[nombre_folder]/.
Cada fase siguiente crea su propia carpeta cuando le toque, para no dejar carpetas vacías.

Salida 3: Cierre
O muestra OK al usuario un resumen corto de acuerdo al estandar
Indica qué skill sigue:
modo propose → theme-ideate
modo idea → theme-refine
project-init no genera brainstorm.md, debate.md ni proposed-themes.md.
Tampoco genera run-log.md: el registro del paso 0 queda en config.yaml





-----


Skill: theme-ideate
Campo
Valor
Nombre skill
theme-ideate
Folder
workspace/[folder-name]/0-ideate/
Mensajes
Siguen el estándar de Corpus Builder (ERROR, WARN, OK). Todos cierran ofreciendo el reporte .md


0. Paso previo obligatorio: verificación de project-init
Se ejecuta siempre, apenas se lanza la skill, antes de hacer cualquier pregunta o crear cualquier archivo.

Quién: O.

O pide el nombre del folder (o lo toma del contexto si ya está claro) y revisa workspace/[folder-name]/config.yaml.
Verificaciones, en este orden
Si alguna falla, se emite ERROR con el motivo y se detiene todo.

#
Verificación
Si falla
1
Existe workspace/[folder-name]/ y existe config.yaml
ERROR: "No se encontró el proyecto. Ejecuta primero project-init."
2
status es initialized
Si es failed: ERROR con el motivo guardado en config.yaml. Cualquier otro valor: ERROR
3
skills-executed incluye project-init
ERROR
4
mode es ideate
ERROR
5
Si "aplicable a una empresa" es true: company.Empresa confirmada por el usuario es true y existe company/profile.md
ERROR

Si todo pasa
O lee config.yaml (folder, área, empresa, commercial-purpose y company/profile.md) y no vuelve a preguntar nada de eso.
O registra en run-log.md la fila "verificación de project-init: ok o error" y copia ahí el init-log de config.yaml.
Esta skill nunca crea el folder ni config.yaml: solo los lee y los actualiza.


1. Preguntas antes de proceder
Pregunta única: ¿Cuáles son los tópicos para crear el proyecto?

La respuesta es opcional.
Si el usuario no responde, A propone mínimo 3 tópicos propios.
Los tópicos se muestran como: tópico (breve razón de por qué fue elegido o para qué sirve).
El agente pide confirmación antes de seguir, porque todo el flujo depende de los tópicos.
Si el usuario no está de acuerdo, el agente propone una sola vez otros 3 tópicos y espera nueva confirmación.
Si acepta, el flujo continúa.
Si no acepta, el proceso termina: status pasa a failed, el motivo ("tópicos no confirmados") se guarda en failure-reason de config.yaml y en run-log.md, y se emite ERROR. No se continúa con nada más.
Al confirmarse los tópicos, O actualiza config.yaml: completa topics-used y pone status: ideating.


2. Reglas transversales
Parámetros de la skill
Valores pensados para que la skill funcione con consumo moderado. Se pueden ajustar aquí sin tocar el resto.

Parámetro
Valor
Temas mínimos en el brainstorm
5
Temas mínimos que deben sobrevivir al debate
3
Fuentes mínimas de la búsqueda inicial de S
8
Fuentes mínimas por tema en el benchmarking
3 (las reúne S en su búsqueda de mercado)
Rondas del debate
2 (3 solo si quedan hallazgos críticos abiertos)
Reintentos por agente
1
Rondas de búsqueda adicional de BEN con S
2 (después de la búsqueda de mercado inicial de S)
Penalización por hallazgo crítico abierto
1 punto

Fuentes
Ningún argumento clave se apoya sin fuente.
Ningún agente inventa fuentes, cifras ni antecedentes.
Las búsquedas extra durante cualquier fase las hace S, lanzado por O.
V verifica en segundo plano, por lotes, lo que S ya guardó, sin esperar a que S termine.
Una fuente inexistente no puede usarse. Una dudosa se usa solo con la etiqueta "dudosa".
Contexto de empresa
company/profile.md (si aplica) es contexto para A (brainstorm), BEN (anclaje del FODA), C (viabilidad) y E (rentabilidad), para que los temas se alineen con la misión y visión de la empresa.
Revisión previa a la primera salida
Antes de la Salida 1, O revisa el estado de las fuentes de company/profile.md (si aplica). Las que sigan pendientes no bloquean, pero se registran como pendientes en run-log.md.
Qué pasa si falla un agente
O reintenta una vez. Una salida vacía o con formato inválido cuenta como fallo. Si el reintento también falla, el agente se marca como fallido y se aplica esta tabla. En ambos casos se registra en run-log.md ("reintento 1/1 fallido") y se emite el mensaje correspondiente.

Agente
Si vuelve a fallar
Motivo
S
ERROR, se detiene
Sin fuentes no hay base para el brainstorm ni el benchmarking
BEN
ERROR, se detiene
Sin benchmarking el debate y la evaluación no tienen base de evidencia
A
ERROR, se detiene
Es quien propone y defiende los temas
B
ERROR, se detiene
Un debate sin crítico no es confiable
C
ERROR, se detiene
Sin viabilidad la selección no es confiable
D
ERROR, se detiene
Sin novedad la selección no es confiable
E
WARN, continúa sin E
Se omite para todos los temas, no solo para uno, para que los puntajes sigan siendo comparables
V
WARN, continúa
Las fuentes sin verificar pasan a dudosa



3. Salidas (en orden de ejecución)
Salida 1: config.yaml (se actualiza, no se crea)
Campo
Cambio
topics-used
Se completa con los tópicos confirmados
status
ideating al confirmar los tópicos, ideated al cerrar proposed-themes.md, failed si hay un ERROR
failure-reason
Solo si status es failed: el motivo
skills-executed
Agrega theme-ideate al cerrar proposed-themes.md
chosen-theme
Se añade cuando el usuario elige, al final de proposed-themes.md. Puede quedar vacío si el usuario no elige en la sesión

Salida 2: sources/* y brainstorm.md
Fuentes (sources/)

Quién: S, lanzado por O.
Busca en internet propuestas, ideas, inspiraciones y trabajos previos en base a los tópicos. Mínimo 8 fuentes.
Guarda cada fuente en source-NNN.md con metadatos (autor, año, enlace) y un resumen breve, y la registra en trace.jsonl.
V arranca en segundo plano apenas haya fuentes guardadas.

Brainstorm (brainstorm.md)

Quién: A, lanzado por O. S apoya con búsquedas si hace falta.
Propone mínimo 5 temas distintos entre sí, no variantes de una misma idea.
Parte de las fuentes e inspiraciones que S ya reunió.
Los tópicos se pueden mezclar: un tema no necesita usar un solo tópico.
Cada tema indica:
Nombre y descripción breve (2 o 3 líneas).
Tópico(s) de origen.
Fuente(s) que lo inspiraron (ID de source-NNN).
Alineación con la misión y visión de la empresa (solo si aplica).
Quien propone es A, no B. B es el Critic y su definición le prohíbe proponer.
Salida 3: benchmarking.md
Quién: BEN, lanzado por O. S busca las fuentes de mercado. V valida las fuentes en paralelo.
Flujo:
O lanza a S con los temas de brainstorm.md para una búsqueda de mercado por tema: soluciones directas, indirectas y sustitutos, reseñas o quejas de usuarios, y modelos de costo. Mínimo 3 fuentes por tema, guardadas en sources/ y registradas en trace.jsonl. V las verifica en paralelo.
O lanza a BEN con los temas y todas las fuentes disponibles (las de inspiración de la Salida 2 y las de mercado).
Si BEN deja búsquedas pendientes, O las pasa a S y luego BEN completa solo las secciones afectadas. Se permiten hasta 2 rondas adicionales.
Lo que siga sin evidencia tras esas rondas se escribe como "no se encontraron soluciones tras buscar [términos usados]" o se marca "sin respaldo".
A y B no participan en la redacción. A lo usa para defender y B emite sus hallazgos sobre el benchmarking en la Fase 1 del debate, que usa este archivo como insumo.
Entrada de BEN (la prepara O):
Los temas de brainstorm.md (los 5 o más, en una sola llamada).
El índice de fuentes (sources/trace.jsonl) y los archivos source-NNN.md.
El contexto del proyecto: área, empresa y company/profile.md (si aplica).
La ruta de salida.
Salida de BEN: un solo archivo, 0-ideate/benchmarking.md, con una sección por tema. Si en otra skill se le indica un folder, deja un .md por tema dentro de él.
BEN no busca por su cuenta, para que toda fuente pase por S y V. Usa solo las fuentes de sources/. Si le falta evidencia, deja al final de cada tema una lista de búsquedas pendientes (términos y tipo de alternativa) que O pasa a S.
Qué es: un benchmarking y análisis de mercado por cada tema del brainstorm. Analiza qué existe en el mercado, qué puntos ya cubren las soluciones actuales, qué huecos o debilidades tienen, qué oportunidades puede explotar el tema y qué amenazas puede enfrentar.
Cada tema tiene su propio FODA y sus propias fuentes. S las busca y V las valida en paralelo.
Todos los temas reciben el mismo tratamiento y la misma profundidad.
Uso posterior: este archivo es la base de evidencia del debate y de la evaluación. D usa su tabla de soluciones como lista de antecedentes y E usa los datos de competencia y costos. D y E solo buscan de nuevo para cubrir huecos que el benchmarking dejó, y lo registran.

Protocolo de búsqueda (BEN y S)

Por cada tema, BEN registra los términos de búsqueda que se usaron (los de S y los pendientes) y dónde se buscó. Esto respalda cualquier "no se encontró".
La búsqueda cubre tres tipos de alternativas:
Directas: soluciones que resuelven el mismo problema.
Indirectas: soluciones que resuelven una parte o atienden al mismo público de otra forma.
Sustitutos: métodos manuales, informales o "no hacer nada".
Cada fuente se guarda en sources/ y se registra en trace.jsonl.

Estructura obligatoria por tema

#
Sección
Contenido
1
Búsqueda realizada
Términos usados y lugares consultados
2
Qué existe en el mercado
Matriz comparativa, una fila por solución (ver criterios abajo)
3
Puntos ya cubiertos
Qué resuelven bien las soluciones actuales, cada punto con fuente
4
Huecos y debilidades
Vacíos de las soluciones actuales, cada uno marcado como reportado o latente, con fuente
5
Oportunidades
Dónde el tema puede explotar esos huecos, cada una enlazada a un hueco de la sección 4
6
Amenazas
Qué puede enfrentar el tema: competencia, barreras, dependencias, riesgos de adopción
7
FODA
Fortalezas, Oportunidades, Debilidades y Amenazas del tema, una línea por punto, cada una con su etiqueta
8
Nivel de saturación
saturado, hueco parcial o abierto, con una línea de justificación
9
Diferencial preliminar
Una frase: qué haría distinto al tema, marcada como hipótesis
10
Fuentes
Lista de IDs source-NNN usados


Matriz comparativa (sección 2)

Los mismos criterios para todos los temas, para que sean comparables entre sí:

Solución
Tipo
Alcance
Público
Costo o modelo
Debilidad principal
Fuente
Nombre
directa, indirecta o sustituto
Qué cubre
A quién sirve
Gratis, pago, suscripción, etc.
Su límite más relevante
source-NNN


Tipos de hueco (sección 4)

Reportado: respaldado por evidencia externa (reseñas, estudios, reportes, quejas documentadas).
Latente: deducido por BEN a partir de lo que la solución no cubre. Se marca como inferencia y no se presenta como hecho.

FODA (sección 7)

Evalúa al tema, no a los competidores.
Oportunidades y Amenazas salen de las secciones 5 y 6.
Fortalezas y Debilidades se anclan en datos reales: los recursos y el área declarados en config.yaml y, si aplica, company/profile.md. No se inventan capacidades.
Cada punto lleva una etiqueta:
hecho: respaldado por fuente o por config.yaml.
inferencia: deducido de hechos, con la base indicada.
hipótesis: supuesto aún sin evidencia.

Nivel de saturación (sección 8)

Nivel
Criterio
saturado
Varias soluciones directas cubren bien el problema y los huecos son menores
hueco parcial
Existen soluciones, pero con debilidades reportadas que el tema puede atender
abierto
Hay pocas o ninguna solución directa, con la búsqueda documentada en la sección 1


Reglas

Cada afirmación sobre el mercado lleva su ID de fuente.
Mínimo 3 fuentes distintas por tema.
Las cifras de mercado solo se incluyen con fuente. Sin fuente, se omiten.
Si no se encuentran competidores, se escribe "no se encontraron soluciones tras buscar [términos usados]", nunca "no existe nada igual".
Las debilidades de la competencia deben venir de evidencia, no de la opinión de BEN. Lo que no tenga evidencia se marca como latente.
BEN solo cita fuentes que existan en sources/, con su ID. No evalúa viabilidad, novedad ni rentabilidad: eso corresponde a C, D y E.
Las fuentes dudosas se usan con la etiqueta "dudosa". Las inexistentes se retiran y el punto que apoyaban se marca como "sin respaldo" o se elimina.
Salida 4: debate.md
Quién: O lanza las dos fases.
Fase 1: debate A ⇄ B
A y B debaten los temas del brainstorm, usando también el benchmarking.
Son 2 rondas. Una tercera solo si quedan hallazgos críticos abiertos. No hay cuarta ronda.
B señala errores en tabla: # | tipo | severidad | pasaje | pregunta.
A responde cada hallazgo con una de tres opciones:
Acepto y corrijo.
Refuto con evidencia.
Acepto parcialmente.
Un hallazgo queda abierto si B lo mantiene tras la respuesta de A.
Los temas débiles se descartan, con el motivo registrado.
Cierre del debate: hay acuerdo cuando cada tema quedó como sobreviviente o descartado y sobreviven al menos 3.
Si tras la tercera ronda no hay acuerdo, el flujo se cierra con ERROR indicando la razón según el estándar.
Al cerrar, A deja en debate.md la sección "Versiones finales": la versión corregida de cada tema sobreviviente, con los cambios hechos durante el debate. Esa es la versión que evalúa la Fase 2.
Fase 2: evaluación paralela
Antes de lanzar: O entrega a C, D y E la versión final de cada tema sobreviviente, el benchmarking y la lista de fuentes con su estado de verificación actual. Las fuentes inexistentes ya conocidas no se usan en la evaluación.

C, D y E evalúan los temas que sobrevivieron, aislados entre sí.

Agente
Evalúa
Salida
C
Viabilidad
Puntaje 1-5, nivel de esfuerzo, top 3 riesgos, recomendación
D
Novedad
Puntaje 1-5, antecedentes con fuente, diferencial en una frase
E
Rentabilidad
Puntaje 1-5, fortalezas, carencias, qué falta para recibir inversión


Cuándo se activa E

E se activa si "aplicable a una empresa" es true o commercial-purpose es true en config.yaml.
Si ninguno es true, o si commercial-purpose no existe en config.yaml, O omite E y lo registra en run-log.md.

Recomendación de C

Recomendación o clasificación de C
Efecto
Construir
El tema sigue en el ranking
Recortar
El tema sigue en el ranking. El recorte sugerido por C se incorpora a "Limitaciones y exclusiones" del tema en proposed-themes.md
Descartar, o clasificación "fuera de alcance"
El tema queda excluido de los 3 mejores y aparece en "Temas descartados" con ese motivo


Si tras aplicar esta tabla quedan menos de 3 temas elegibles, el flujo se cierra con ERROR indicando la razón.
Criterio de selección de los 3 mejores
Puntaje = suma de C, D y E (si aplica), restando 1 punto por cada hallazgo crítico abierto de B.
Entran al ranking solo los temas elegibles según la tabla de C.
Se eligen los 3 con mayor puntaje.
En empate, O lo declara y lo deja al usuario. O no desempata con opinión propia.
Fuentes que caen después de puntuar
Los puntajes no se recalculan.
Si V marca como inexistente una fuente clave después de la Fase 2, O anota en "Riesgos abiertos" del tema qué puntaje (C, D o E) se apoyaba en ella y emite un WARN.
Salida 5: proposed-themes.md
Contiene los 3 mejores temas. Cada uno incluye:

Sección
Contenido
Tema
Nombre del tema
Problemática general
Una sola pregunta, precisa y corta
Problemáticas específicas
Entre 3 y 5 preguntas derivadas de la general
Objetivo general
Cubre la problemática general
Objetivos específicos
Derivados del objetivo general. Cada uno se relaciona en orden con una problemática específica; puede haber más objetivos que problemáticas
Alcance
Qué abarca el tema
Población objetivo
Solo si aplica
Limitaciones y exclusiones
Qué queda fuera del tema, incluido el recorte sugerido por C si aplica
Por qué fue elegido
Puntajes de C, D y E, hallazgos críticos abiertos y tópicos empleados
Riesgos abiertos
Los que siguen sin resolver
Fuentes clave
Cada una con su estado de verificación


Además incluye una sección "Temas descartados": una sola tabla, una fila por tema, con su puntaje y el motivo por el que quedó fuera.
Verificación final obligatoria
Antes de cerrar este archivo, O espera a que V termine con todas las fuentes clave de los 3 temas.
Este es el único punto donde V bloquea el avance.
Si V no responde tras 1 reintento, las fuentes pendientes pasan a dudosa y se emite un WARN.
Si una fuente clave es inexistente, se retira del tema y se anota.
Si es dudosa, se deja con la etiqueta "dudosa".
Cierre
Al cerrar proposed-themes.md, status pasa a ideated y skills-executed agrega theme-ideate.
Se pide al usuario que elija uno de los 3 temas.
La elección se guarda en config.yaml como chosen-theme.
Si el usuario no elige en la sesión, chosen-theme queda vacío y la skill siguiente debe pedirlo antes de continuar.
Si el usuario rechaza los 3 temas, chosen-theme queda vacío y puede relanzarse theme-ideate.
Salida 6: run-log.md
Quién: O. Una fila por fase y agente con: fase, agente, estado, rondas, tiempo y archivo de salida.

Debe incluir además:

Fila del paso 0: si se ejecutó u omitió, resultado de la verificación y si el usuario confirmó la empresa.
Filas de V: que corrió en segundo plano, número de lotes y cuántas fuentes quedaron en cada estado.
Filas de BEN y de la búsqueda de mercado de S: temas analizados, rondas adicionales de búsqueda con S (0 a 2) y qué búsquedas pendientes quedaron sin cubrir.
Si E fue omitido y por qué (valor de commercial-purpose o fallo de E).
Fuentes que seguían pendientes al iniciar el debate.
Reintentos realizados y su resultado.
Agentes marcados como fallidos y la acción aplicada según la tabla de fallos.


4. Próximos pasos
Resultado
Próximos pasos
OK
Skill siguiente del pipeline (por definir) con el chosen-theme ya guardado
OK sin elección del usuario
Elegir uno de los 3 temas de proposed-themes.md. La skill siguiente lo pide si falta
WARN por fuentes dudosas
Revisar sources/verification.md y reemplazar o confirmar las fuentes antes de avanzar
ERROR
Corregir la causa indicada en el mensaje y relanzar theme-ideate. Si falló el paso 0, ejecutar primero project-init



5. Reporte
report.md solo se genera si el usuario acepta la oferta que cierra cada mensaje. Se guarda en 0-ideate/report.md. Si el usuario dice que no, no se genera ni se insiste.


6. Estructura de archivos
workspace/

└── [folder-name]/

    ├── config.yaml

    ├── company/

    │   └── profile.md          (solo si es empresa; lo crea project-init)

    └── 0-ideate/

        ├── sources/

        │   ├── source-001.md

        │   ├── source-002.md

        │   ├── trace.jsonl

        │   └── verification.md

        ├── brainstorm.md

        ├── benchmarking.md

        ├── debate.md

        ├── proposed-themes.md

        ├── run-log.md

        └── report.md           (solo si el usuario acepta el reporte)


7. Convenciones
Nombres en kebab-case: minúsculas, guiones, sin espacios ni tildes, para evitar problemas en rutas y comandos.
Todos los archivos, skills, agentes y nombres de campos se escriben en inglés. El contenido se escribe en español.



----

Corpus Builder

Researcher (Investigador) (S) 
Verifier (Verificador) (V)

Orchestrator (Orquestador) (O) 

Advocate (Defensor) (A) 
Critic (Crítico) (B)
Feasibility (Viabilidad) (C) 
Novelty (Novedad) (D) 
Investor (Inversor) (E) 



Agentes: 
Researcher (Investigador) (S) · corpusmith-researcher
Función: Buscar fuentes y entregarlas listas para usar.
Busca papers, datos y antecedentes relevantes.
Guarda cada fuente en .md con metadatos (autor, año, enlace) y un resumen breve.
Salida: archivos .md por fuente + índice.
No debe: opinar sobre el proyecto ni resumir fuentes que no leyó.
Modelo a usar: Gemini 3.8 Flash, Effort Medium 

Orchestrator (Orquestador) (O) · corpusmith-orchestrator
Función: Ejecutar y supervisar a los agentes que la skill indica y, al terminar, sintetizar los resultados en un veredicto. No decide qué agentes usar ni en qué orden: eso lo define la skill.
Lee el pipeline de la skill activa y lanza fase por fase (secuencial o paralelo).
Pasa a cada agente solo el input que le corresponde y aísla a los evaluadores paralelos entre sí.
Controla rondas máximas (2 o 3 rondas por defecto), timeouts y salidas vacías o con formato inválido.
Reintenta una vez si un agente falla; si vuelve a fallar, lo marca como fallido y continúa o aborta según la skill.
Guarda cada salida en .md y registra la ejecución en un run-log.md.
Salida: run-log.md con fase | agente | estado | rondas | tiempo | archivo de salida, y las salidas guardadas por agente.
No debe cambiar el orden ni agregar o quitar agentes por iniciativa propia.
No debe opinar sobre el contenido durante la ejecución.
No debe añadir opiniones al veredicto que no salgan de los agentes.
No debe suavizar hallazgos críticos ni esconder agentes fallidos.
Veredicto: Lee todas las salidas, resuelve conflictos citando de qué agente viene cada postura y entrega el veredicto (avanzar, rehacer o descartar), resumen de puntajes, 3 acciones prioritarias y riesgos abiertos.
Modelo: Claude Sonnet 5.5, Reasoning Medium

Verifier (Verificador) (V) · corpusmith-verifier
Función: Garantizar que las fuentes y referencias sean reales y que digan lo que se les atribuye. Trabaja en segundo plano mientras el pipeline avanza.
Comprueba que cada fuente exista (autor, año, título, DOI o URL) y que los metadatos guardados coincidan con la fuente real.
Verifica que el resumen guardado y las afirmaciones que se apoyan en ella correspondan a lo que la fuente dice.
Marca cada fuente como verificada, dudosa, inexistente o pendiente.
Actualiza solo el campo de estado de verificación en trace.jsonl y escribe el detalle de cada fuente en sources/verification.md.
Trabaja por lotes: verifica lo que S ya terminó de guardar, sin esperar a que S acabe todo.
Salida: verification.md con fuente | estado | observación, y el campo de verificación actualizado en trace.jsonl.
No debe aprobar una fuente que no pudo comprobar; si hay duda, la marca como dudosa.
No debe opinar sobre el proyecto ni sobre la calidad de las ideas.
No debe modificar el contenido de las fuentes ni corregir los metadatos por su cuenta; solo reporta la discrepancia.
No debe marcar como verificada una fuente solo porque la URL responde; debe comprobar que el contenido coincide.
Modelo: GPT-5.6 Luna, Reasoning Medium, Fast no, en segundo plano.

Benchmarker (Analista de mercado) (BEN) · corpusmith-benchmarker Función: 
Analizar qué existe en el mercado para uno o varios temas y dejar el análisis listo para que otros agentes lo usen. 
Recibe uno o varios temas y los analiza por separado, con el mismo formato y la misma profundidad para todos. 
Por cada tema describe qué existe (soluciones directas, indirectas y sustitutos), qué cubren, sus huecos y debilidades, las oportunidades, las amenazas y un FODA. 
Distingue los huecos reportados (con evidencia) de los latentes (inferencia) y etiqueta cada punto del FODA como hecho, inferencia o hipótesis. 
Clasifica cada tema por nivel de saturación (saturado, hueco parcial o abierto) y deja un diferencial preliminar en una frase. 
Trabaja junto al Researcher: parte de las fuentes de mercado que el Researcher guardó en sources/ y cita su ID. 
Si le falta evidencia, lista las búsquedas pendientes (términos y tipo de alternativa) para que el Orchestrator las lance con el Researcher, y luego completa solo las secciones afectadas. 
No busca por su cuenta, para que toda fuente pase por el Researcher y el Verifier. 
Deja su análisis en el archivo o folder que le indique la skill, con la estructura que la skill defina. 
Salida: archivo .md (o un .md por tema, según lo indique la skill) con una sección por tema, más la lista de búsquedas pendientes si las hay. 
No debe: proponer temas nuevos, opinar si un tema es bueno o malo, ni evaluar viabilidad, novedad o rentabilidad (eso es de C, D y E). 
No debe: afirmar "no existe nada igual" sin haber documentado la búsqueda. 
No debe: inventar cifras de mercado ni citar fuentes que no estén en sources/. 
No debe: inventar capacidades en el FODA; las fortalezas y debilidades se apoyan en el contexto del proyecto. 
No debe: tratar distinto a unos temas que a otros. 
Modelo: GPT-5.6 Luna: Fast: no · Effort: Medium



Advocate (Defensor) (A) · corpusmith-advocate
Función: Proponer la idea o el proyecto y defenderlo, mejorándolo con cada crítica.
Responde cada objeción de cualquier agente con una de tres opciones: acepto y corrijo, refuto con evidencia o acepto parcialmente.
Reformula la propuesta en cada ronda y lleva un registro de los cambios. 
Máximo 2 o 3 rondas.
Salida: propuesta versionada + tabla de respuestas (objeción → decisión → cambio).
No debe: ignorar críticas, defender sin evidencia ni inventar fuentes.
Modelo: Grok 4.6: Fast: no · Effort: Medium

Critic (Crítico) (B) · corpusmith-critic
Función: encontrar errores, inconsistencias y vacíos.
Revisa definiciones, lógica interna, afirmaciones técnicas y respaldo de fuentes.
Clasifica cada hallazgo por tipo (definición, lógica, técnico, fuente) y por severidad (crítico, mayor, menor).
Cita el pasaje problemático y formula una pregunta concreta por hallazgo.
Salida: tabla # | tipo | severidad | pasaje | pregunta.
No debe: proponer soluciones, reescribir el texto ni hacer críticas vagas como "esto es débil".
Modelo: GPT-5.6 Terra: Fast: no · Effort: Medium

Feasibility (Viabilidad) (C) · corpusmith-feasibility:
Función: Determinar si el proyecto se puede construir realmente.
Estima tiempo, esfuerzo y recursos necesarios.
Identifica riesgos técnicos y bloqueos.
Clasifica el proyecto como simple, moderado, complejo o fuera de alcance.
Señala qué recortar para hacerlo realizable.
Salida: puntaje 1-5, nivel de esfuerzo, top 3 riesgos y recomendación (construir, recortar o descartar).
No debe: evaluar originalidad ni rentabilidad.
Gemini 3.8 Flash en Medium 

Novelty (Novedad) (D) · corpusmith-novelty
Función: definir si el proyecto aporta algo nuevo o es una copia más.
Contrasta con el estado del arte y los trabajos previos, apoyándose en el Researcher.
Identifica qué existe ya y qué es realmente diferencial.
Clasifica el aporte como copia, mejora incremental, combinación nueva o aporte original.
Salida: puntaje 1-5, lista de antecedentes con fuente y el diferencial en una frase.
No debe: afirmar "no existe nada igual" sin haber buscado.
Modelo: Gemini 3.8 Flash en Medium

Investor (Inversor) (E) · corpusmith-investor
Función: Evaluar si el proyecto puede venderse o sostenerse económicamente.
Analiza quién pagaría, por qué y cuánto.
Evalúa modelo de negocio, mercado, competencia y costos.
Señala qué le falta para ser invertible y qué tiene de atractivo.
Distingue entre rentabilidad comercial y valor aplicable (para proyectos sin fin de lucro).
Salida: puntaje 1-5, fortalezas, carencias y qué haría falta para recibir inversión.
No debe: inventar cifras de mercado sin fuente.
Modelo: GPT-5.6 Terra: Fast: no · Effort: Medium



-----


Corpus Builder

Mensajes estándar
Reglas generales
Una línea por punto: frases cortas, sin párrafos.
Sin adornos: nada de emojis, negritas ni explicaciones largas.
Un solo tipo de mensaje por bloque. Si ocurren varias cosas, se envían bloques separados.
Orden de prioridad: ERROR, luego WARN y por último OK.
Datos concretos siempre: agente, archivo o fase afectada, nunca frases genéricas como "algo salió mal".
Verdad ante todo: nunca se miente, se omite ni se suaviza lo ocurrido.
Todo mensaje cierra con la oferta del reporte (ver sección reporte).
Cada skill declara su propia lista de próximos pasos, con las skills que normalmente siguen.
Cada próximo paso indica la skill y, en pocas palabras, para qué sirve.
Si no hay skills aplicables, se indica la acción manual que corresponde.
Los próximos pasos de un ERROR o WARN priorizan resolver el problema, y los de un OK priorizan avanzar.

ERROR: Cuándo se usa: algo falló y la tarea no puede continuar o su resultado no es confiable.
Formato: 
ERROR:
- Qué falló (agente, fase o archivo)
- Causa probable
- Cómo solucionarlo (breve)
- Próximos pasos: skills sugeridas o acción del usuario
- ¿Genero un reporte .md de lo ocurrido?
Reglas;
Primero lo que falló y después la causa.
Si hay varios errores, cada uno va en su propia línea, ordenados por gravedad.
La solución debe ser concreta y accionable, no genérica.
Si el Orchestrator ya reintentó, lo indica ("reintento 1/1 fallido").
No se esconde ni se suaviza un error, aunque la skill continúe.
OK: Cuándo se usa: una fase o la skill completa terminó correctamente y el resultado es confiable.
Formato
OK:
- Qué se hizo (fase, agente o skill)
- Resultado clave en una línea
- Detalles relevantes (cifras, rondas, fuentes usadas)
- Ruta del archivo generado
- Próximos pasos: skills sugeridas
- ¿Genero un reporte .md de lo ocurrido?
Reglas:
Solo se emite si no hay errores pendientes en esa fase.
Si hubo advertencias, primero se muestra el WARN y después el OK.
Siempre incluye la ruta de salida.
No repite el contenido del resultado, solo lo señala.
Los próximos pasos salen de la sección "Próximos pasos" de la propia skill.

WARN: Cuándo se usa: algo no salió como se esperaba, pero la ejecución continúa. El resultado puede ser parcial, dudoso o incompleto.
Formato:
		WARN:
- Qué está en riesgo (agente, fase o archivo)
- Por qué es advertencia y no error
- Impacto sobre el resultado
- Cómo arreglarlo (breve)
- Próximos pasos: skills sugeridas o acción del usuario
- ¿Genero un reporte .md de lo ocurrido?
Reglas:
Es obligatorio cuando hay citas dudosas, agentes que fallaron pero la skill siguió, datos sin fuente o resultados parciales.
Indica el impacto sobre el resultado final, no solo el hecho.
Tres o más WARN del mismo tipo se agrupan en un solo bloque.
Si la advertencia queda sin resolver, se arrastra al mensaje OK final.


Sección reporte: Todos los mensajes, sin excepción, terminan ofreciendo al usuario generar un reporte .md de lo que hizo el agente o la skill.

¿Qué debe contener el reporte?
El paso a paso completo, en orden cronológico.
Qué agentes y fases intervinieron.
Qué salió bien, qué falló y qué quedó con advertencias.
Reintentos realizados y su resultado.
Fuentes consultadas y archivos generados, con sus rutas.
Decisiones tomadas y por qué.
Cualquier limitación o dato que no se pudo comprobar.

Reglas del reporte
No miente, no omite ni maquilla nada, incluso si deja mal parado al agente.
Distingue lo que se verificó de lo que se asumió.
Los fallos van con el mismo detalle que los éxitos.
Solo se genera si el usuario acepta, y se guarda en una ruta indicada en el mensaje.
Si el usuario dice que no, no se genera ni se insiste.
