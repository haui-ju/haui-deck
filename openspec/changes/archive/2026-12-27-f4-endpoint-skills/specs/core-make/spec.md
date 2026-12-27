## REMOVED Requirements

### Requirement: Una carpeta por endpoint
**Reason**: la skill pasó a `deck-front-endpoint-core` con carpetas por servicio.
**Migration**: ver la capacidad `endpoint-core`.

### Requirement: El doc es el contrato
**Reason**: movido a `endpoint-core`.
**Migration**: ver `endpoint-core`.

### Requirement: Path literal en el service
**Reason**: movido a `endpoint-core`.
**Migration**: ver `endpoint-core`.

### Requirement: No duplicar
**Reason**: reemplazado por el reuso y los choques de `endpoint-core`.
**Migration**: ver `endpoint-core`.

### Requirement: Nombre del recurso en paths anidados
**Reason**: reemplazado por la regla de una carpeta por palabra.
**Migration**: ver `endpoint-core`.

### Requirement: Instancia HTTP estándar
**Reason**: las instancias viven en `core/instances` con `@haui-ju/api` (F4.16).
**Migration**: ver `api-package`.

### Requirement: Validación con backend real
**Reason**: la validación con backend real sigue pendiente y se vuelve a pedir por `endpoint-core`.
**Migration**: ninguna.
