## Decisiones

- **Orden de las escrituras:** (a) último mensaje que llega gana, descartada: el orden de llegada cambia por pestaña y diverge; (b) versión `(reloj, pestaña)` con reloj de Lamport, elegida. El reloj toma además la hora de la pestaña (`max(visto + 1, hora)`), así un reinicio pedido por una pestaña que no tiene el estado gana a escrituras anteriores en el tiempo.
- **Reinicio de namespace y global:** el mensaje de control lleva el reloj (mayor que el visto en el namespace) y cada pestaña lo aplica con la versión `(reloj, ~pestaña)`: el prefijo `~` ordena por encima de cualquier id, así a reloj igual el reinicio gana.
- **Forma de lo recibido:** por defecto se compara `typeof`, `null` y arreglo con el valor inicial (no se revisa si el inicial es `null` o `undefined`); `validate` reemplaza la revisión por la del usuario. Lo que no trae versión se descarta y se avisa.
- **`answer`:** cada registro lleva un token; quitar uno ya reemplazado no borra el nuevo.
- **Fuera:** que un script del mismo origen pueda enviar un valor bien formado no se puede impedir; se documenta y se valida con `validate`.
