## Decisiones

- **Dónde comprobar:** (a) cada script con su propio `realpath`, descartada: ya hay cuatro variantes inconsistentes; (b) un helper único en `haui-config.mjs` (copia idéntica en todas las skills), elegida.
- **Semántica:** un enlace cuyo destino real queda dentro del proyecto es válido; uno que sale, o un enlace roto, se rechaza. Se resuelve el ancestro existente más profundo para cubrir carpetas aún no creadas.
- **Orden:** los scripts comprueban todos los destinos antes de escribir el primero, para que el error diga "No se modificó nada".
