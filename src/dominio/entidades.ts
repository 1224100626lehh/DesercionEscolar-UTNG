import { limitarPorcentaje, type NivelRiesgo } from './reglas'

/**
 * Entidades del Caso C. Cada una tiene su función `normalizar*`, que limpia datos
 * venidos de localStorage o de la API (espacios, tipos, rangos) antes de usarlos.
 */

const texto = (v: unknown) => (typeof v === 'string' ? v.trim() : '')
const numero = (v: unknown, defecto = 0) => {
  const n = typeof v === 'number' ? v : Number(v)
  return Number.isFinite(n) ? n : defecto
}
const entero = (v: unknown, min: number, max: number) => Math.min(max, Math.max(min, Math.round(numero(v, min))))

// ---------- Tutor ----------
export type Rol = 'tutor' | 'coordinador'

export interface Tutor {
  id: string
  nombre: string
  correo: string
  rol: Rol
}

export function normalizarTutor(d: Partial<Tutor>): Tutor {
  return {
    id: texto(d.id),
    nombre: texto(d.nombre),
    correo: texto(d.correo).toLowerCase(),
    rol: d.rol === 'coordinador' ? 'coordinador' : 'tutor',
  }
}

// ---------- Estudiante ----------
export interface Estudiante {
  id: string
  matricula: string
  nombre: string
  cuatrimestre: 1 | 2 | 3
  grupo: string
  tutorId: string
}

export function normalizarEstudiante(d: Partial<Estudiante>): Estudiante {
  return {
    id: texto(d.id),
    matricula: texto(d.matricula),
    nombre: texto(d.nombre),
    cuatrimestre: entero(d.cuatrimestre, 1, 3) as 1 | 2 | 3,
    grupo: texto(d.grupo).toUpperCase(),
    tutorId: texto(d.tutorId),
  }
}

// ---------- Registro semanal (variables del RF1) ----------
export interface RegistroSemanal {
  id: string
  estudianteId: string
  semana: number // 1–6
  asistencia: number // % acumulado de asistencia
  entregas: number // % de entregas a tiempo
  promedioParcial: number // % (calificación 0–10 × 10)
  parcialesReprobados: number
  semanasSinEntregar: number // semanas consecutivas sin entregar
  fecha: string // ISO
}

export function normalizarRegistroSemanal(d: Partial<RegistroSemanal>): RegistroSemanal {
  return {
    id: texto(d.id),
    estudianteId: texto(d.estudianteId),
    semana: entero(d.semana, 1, 6),
    asistencia: limitarPorcentaje(numero(d.asistencia)),
    entregas: limitarPorcentaje(numero(d.entregas)),
    promedioParcial: limitarPorcentaje(numero(d.promedioParcial)),
    parcialesReprobados: entero(d.parcialesReprobados, 0, 6),
    semanasSinEntregar: entero(d.semanasSinEntregar, 0, 6),
    fecha: texto(d.fecha) || new Date().toISOString(),
  }
}

// ---------- Resultado del motor / Alerta (RF2) ----------
/** Proposiciones evaluadas de la regla G ≡ (A ∧ P) ∨ T. */
export interface EvaluacionLogica {
  A: boolean
  P: boolean
  T: boolean
  G: boolean
}

/** Factor explicable que empujó el porcentaje (RNF2). Nunca etiquetas sobre la persona. */
export interface Factor {
  variable: 'asistencia' | 'entregas' | 'promedioParcial'
  valor: number // %
  peso: number // 0–1, cuánto influyó
  descripcion: string // lenguaje claro para el tutor
}

export type EstadoAlerta = 'nueva' | 'en_seguimiento' | 'atendida'

export interface Alerta {
  id: string
  estudianteId: string
  tutorId: string
  semana: number
  porcentaje: number
  nivel: NivelRiesgo
  derechoEvaluacion: boolean
  logica: EvaluacionLogica
  factores: Factor[]
  estado: EstadoAlerta
  versionModelo: string
  fecha: string
}

export function normalizarAlerta(d: Partial<Alerta>): Alerta {
  const nivel: NivelRiesgo =
    d.nivel === 'riesgo_alto' || d.nivel === 'riesgo_medio' ? d.nivel : 'fuera_de_riesgo'
  const estado: EstadoAlerta =
    d.estado === 'en_seguimiento' || d.estado === 'atendida' ? d.estado : 'nueva'
  return {
    id: texto(d.id),
    estudianteId: texto(d.estudianteId),
    tutorId: texto(d.tutorId),
    semana: entero(d.semana, 1, 6),
    porcentaje: limitarPorcentaje(numero(d.porcentaje)),
    nivel,
    derechoEvaluacion: Boolean(d.derechoEvaluacion),
    logica: {
      A: Boolean(d.logica?.A),
      P: Boolean(d.logica?.P),
      T: Boolean(d.logica?.T),
      G: Boolean(d.logica?.G),
    },
    factores: Array.isArray(d.factores) ? d.factores : [],
    estado,
    versionModelo: texto(d.versionModelo),
    fecha: texto(d.fecha) || new Date().toISOString(),
  }
}

// ---------- Bitácora de trazabilidad (RF4) ----------
export type AccionBitacora = 'alerta_generada' | 'alerta_consultada' | 'intervencion_registrada' | 'registro_capturado' | 'inicio_sesion'

export interface EntradaBitacora {
  id: string
  fecha: string
  tutorId: string
  accion: AccionBitacora
  estudianteId?: string
  alertaId?: string
  /** Variables consideradas, umbral aplicado y versión del modelo, cuando aplica. */
  detalle: Record<string, string | number | boolean>
}

export function normalizarEntradaBitacora(d: Partial<EntradaBitacora>): EntradaBitacora {
  return {
    id: texto(d.id),
    fecha: texto(d.fecha) || new Date().toISOString(),
    tutorId: texto(d.tutorId),
    accion: d.accion ?? 'alerta_consultada',
    estudianteId: d.estudianteId ? texto(d.estudianteId) : undefined,
    alertaId: d.alertaId ? texto(d.alertaId) : undefined,
    detalle: d.detalle ?? {},
  }
}

// ---------- Intervención del tutor ----------
export interface Intervencion {
  id: string
  alertaId: string
  estudianteId: string
  tutorId: string
  tipo: string
  nota: string
  fecha: string
}

export function normalizarIntervencion(d: Partial<Intervencion>): Intervencion {
  return {
    id: texto(d.id),
    alertaId: texto(d.alertaId),
    estudianteId: texto(d.estudianteId),
    tutorId: texto(d.tutorId),
    tipo: texto(d.tipo),
    nota: texto(d.nota),
    fecha: texto(d.fecha) || new Date().toISOString(),
  }
}

// ---------- Sesión ----------
export interface Sesion {
  tutor: Tutor
  iniciada: string
  /** Solo en modo API: JWT emitido por el backend. */
  token?: string
}
