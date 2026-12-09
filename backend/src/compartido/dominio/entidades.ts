import type { NivelRiesgo } from './reglas-porcentuales';

/**
 * Entidades del dominio. Coinciden con los modelos Prisma del agente 03a,
 * pero no dependen de Prisma: los repositorios concretos mapean entre ambos.
 * Los porcentajes son `number | null`: null = "Sin dato", nunca 0 %.
 */
export type RolUsuario = 'TUTOR' | 'COORDINADOR';
export type EstadoAlerta = 'NUEVA' | 'EN_SEGUIMIENTO' | 'ATENDIDA';
export type TipoIntervencion = 'CONVERSACION' | 'CANALIZACION' | 'SEGUIMIENTO_TAREAS' | 'OTRO';
export type EstadoIntervencion = 'PENDIENTE' | 'EN_SEGUIMIENTO' | 'CERRADA';

export interface Usuario {
  id: string;
  nombre: string;
  apellidos: string;
  correo: string;
  rol: RolUsuario;
  activo: boolean;
  createdAt: Date;
  updatedAt: Date;
}

/** Usuario + hash; solo lo ven el repositorio y el módulo de autenticación. */
export interface UsuarioConCredencial extends Usuario {
  passwordHash: string;
}

export interface Sesion {
  id: string;
  usuarioId: string;
  tokenHash: string;
  expiraEn: Date;
  revocada: boolean;
  creadaEn: Date;
}

export interface Estudiante {
  id: string;
  tutorId: string;
  nombres: string;
  apellidos: string;
  numeroControl: string;
  correoInstitucional: string;
  cuatrimestre: 1 | 2 | 3;
  grupo: string;
  activo: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface RegistroSemanal {
  id: string;
  estudianteId: string;
  semana: number;
  asistenciaPct: number | null;
  entregasPct: number | null;
  promedioPct: number | null;
  parcialesReprobados: number | null;
  semanasSinEntregar: number | null;
  porcentajeGlobal: number | null;
  nivelRiesgo: NivelRiesgo | null;
  derechoEvaluacion: boolean | null;
  updatedAt: Date;
}

/** Proposiciones de G ≡ (A ∧ P) ∨ T */
export interface EvaluacionLogica {
  A: boolean;
  P: boolean;
  T: boolean;
  G: boolean;
}

/** Factor explicable (RNF2): describe un hecho observable, nunca a la persona. */
export interface Factor {
  variable: 'asistencia' | 'entregas' | 'promedio';
  valor: number;
  peso: number;
  descripcion: string;
}

export interface Alerta {
  id: string;
  estudianteId: string;
  tutorId: string;
  semana: number;
  nivelRiesgo: NivelRiesgo;
  porcentajeGlobal: number;
  factores: Factor[];
  logica: EvaluacionLogica;
  sinDerechoEvaluacion: boolean;
  estado: EstadoAlerta;
  versionModelo: string;
  createdAt: Date;
}

export interface Intervencion {
  id: string;
  estudianteId: string;
  tutorId: string;
  alertaId: string | null;
  tipo: TipoIntervencion;
  fecha: Date;
  nota: string;
  estado: EstadoIntervencion;
  createdAt: Date;
  updatedAt: Date;
}

/** RF4 — solo inserción. */
export interface EntradaBitacora {
  id: string;
  usuarioId: string | null;
  estudianteId: string | null;
  accion: string;
  detalle: Record<string, unknown> | null;
  umbralAplicado: number | null;
  versionModelo: string | null;
  createdAt: Date;
}

/** Usuario autenticado que viaja en `request.user` (03b). Sin datos sensibles. */
export interface UsuarioAutenticado {
  id: string;
  rol: RolUsuario;
  sesionId: string;
}

/** Respuesta paginada estándar de todos los listados (04). */
export interface Pagina<T> {
  items: T[];
  total: number;
  page: number;
  totalPages: number;
}
