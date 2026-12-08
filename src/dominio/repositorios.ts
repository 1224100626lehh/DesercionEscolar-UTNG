import type {
  Alerta,
  EntradaBitacora,
  Estudiante,
  Intervencion,
  RegistroSemanal,
  Sesion,
  Tutor,
} from './entidades'

/**
 * Contratos de acceso a datos. Hoy los cumple `localStorage`; mañana la API.
 * Todas las operaciones son asíncronas para que el cambio no toque ninguna pantalla.
 * Errores posibles: ErrorNoEncontrado, ErrorCredenciales, ErrorNegocio (fallo de red/almacenamiento).
 */

export interface RepositorioTutores {
  listar(): Promise<Tutor[]>
  obtener(id: string): Promise<Tutor> // ErrorNoEncontrado
  /** Devuelve el tutor (y el token en modo API) si coinciden. ErrorCredenciales si no. */
  verificarCredenciales(correo: string, contrasena: string): Promise<{ tutor: Tutor; token?: string }>
}

export interface RepositorioEstudiantes {
  listar(filtro?: { tutorId?: string; cuatrimestre?: number }): Promise<Estudiante[]>
  obtener(id: string): Promise<Estudiante> // ErrorNoEncontrado
}

export interface RepositorioRegistros {
  listarPorEstudiante(estudianteId: string): Promise<RegistroSemanal[]> // ordenados por semana
  /** Crea o reemplaza el registro de esa semana para ese estudiante. */
  guardar(registro: Omit<RegistroSemanal, 'id'>): Promise<RegistroSemanal>
}

export interface RepositorioAlertas {
  listar(filtro?: { tutorId?: string; estudianteId?: string; semana?: number }): Promise<Alerta[]>
  obtener(id: string): Promise<Alerta> // ErrorNoEncontrado
  guardar(alerta: Omit<Alerta, 'id'>): Promise<Alerta>
  cambiarEstado(id: string, estado: Alerta['estado']): Promise<Alerta>
}

export interface RepositorioBitacora {
  listar(filtro?: { tutorId?: string; estudianteId?: string }): Promise<EntradaBitacora[]> // más reciente primero
  registrar(entrada: Omit<EntradaBitacora, 'id' | 'fecha'>): Promise<EntradaBitacora>
}

export interface RepositorioIntervenciones {
  listarPorAlerta(alertaId: string): Promise<Intervencion[]>
  listarPorEstudiante(estudianteId: string): Promise<Intervencion[]>
  guardar(intervencion: Omit<Intervencion, 'id' | 'fecha'>): Promise<Intervencion>
}

export interface RepositorioSesion {
  obtener(): Sesion | null
  guardar(sesion: Sesion): void
  cerrar(): void
}
