export default {
  loading: 'Cargando usuarios…',
  loadError: 'No se pudo cargar la lista',
  inactive: ' (baja)',
  remove: 'Eliminar {name}',
  previous: 'Anterior',
  next: 'Siguiente',
  page: 'Página {page} de {last}',
  shown: 'Mostrando {count} de {total} usuarios',
  total: {
    '=0': 'Sin usuarios',
    '=1': 'Un usuario',
    '<=10': '{value} usuarios',
    '>10': 'Muchos usuarios ({value})',
  },
} as const;
