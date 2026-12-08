/**
 * Constantes de rutas (agente 06-navegacion): única fuente de nombres.
 * Ninguna pantalla escribe rutas a mano; todas usan estas constantes.
 */
export const RUTAS = {
  login: '/login',
  panel: '/',
  estudiantes: '/estudiantes',
  nuevoEstudiante: '/estudiantes/nuevo',
  alertas: '/alertas',
  intervenciones: '/intervenciones',
  nuevaIntervencion: '/intervenciones/nueva',
  tutores: '/tutores',
  bitacora: '/bitacora',
  perfil: '/perfil',
  noAutorizado: '/no-autorizado',
  noEncontrado: '/404',
  catalogo: '/catalogo',
  estudiante: (id: string) => `/estudiantes/${id}`,
  editarEstudiante: (id: string) => `/estudiantes/${id}/editar`,
  simuladorEstudiante: (id: string) => `/estudiantes/${id}/simulador`,
  alerta: (id: string) => `/alertas/${id}`,
  editarIntervencion: (id: string) => `/intervenciones/${id}/editar`,
} as const

/** Patrones con parámetros, solo para declarar las rutas en el router. */
export const PATRONES = {
  estudiante: '/estudiantes/:id',
  editarEstudiante: '/estudiantes/:id/editar',
  simuladorEstudiante: '/estudiantes/:id/simulador',
  alerta: '/alertas/:id',
  editarIntervencion: '/intervenciones/:id/editar',
} as const
