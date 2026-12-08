import { ErrorValidacion } from './errores'

/**
 * Reglas de campos de cada formulario. De aquí salen la validación de los casos de uso
 * y los atributos de los controles de la interfaz (required, min, max, maxLength...).
 */
export type TipoCampo =
  | 'texto'
  | 'correo'
  | 'contrasena'
  | 'area_texto'
  | 'entero'
  | 'decimal'
  | 'porcentaje'
  | 'seleccion'
  | 'fecha'

export interface ReglaCampo {
  tipo: TipoCampo
  etiqueta: string
  obligatorio: boolean
  longitudMinima?: number
  longitudMaxima?: number
  minimo?: number
  maximo?: number
  opciones?: readonly string[]
  /** El texto no puede contener dígitos (nombres propios). */
  sinNumeros?: boolean
  /** El texto solo puede contener dígitos (número de control). */
  soloDigitos?: boolean
}

export type ReglasFormulario = Record<string, ReglaCampo>

const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * Orden de validación:
 * 1. Vacío → "Este campo es obligatorio"
 * 2. Formato fijo (correo, número)
 * 3. Longitud mínima / máxima (texto)
 * 4. Rango mínimo / máximo (números)
 * 5. Opción permitida (selección)
 * Un campo vacío no es un cero.
 */
export function validarCampo(regla: ReglaCampo, valorCrudo: unknown): string | null {
  const valor = typeof valorCrudo === 'string' ? valorCrudo.trim() : valorCrudo
  const vacio = valor === undefined || valor === null || valor === ''

  if (vacio) return regla.obligatorio ? 'Este campo es obligatorio.' : null

  if (regla.tipo === 'correo' && !CORREO.test(String(valor))) return 'Escribe un correo válido.'

  if (regla.tipo === 'fecha') {
    const textoFecha = String(valor).slice(0, 10)
    const fecha = new Date(`${textoFecha}T00:00:00`)
    if (Number.isNaN(fecha.getTime())) return 'Escribe una fecha válida.'
    const finDeHoy = new Date()
    finDeHoy.setHours(23, 59, 59, 999)
    if (fecha > finDeHoy) return 'La fecha no puede ser futura.'
    return null
  }

  const numerico = regla.tipo === 'entero' || regla.tipo === 'decimal' || regla.tipo === 'porcentaje'
  if (numerico) {
    const n = typeof valor === 'number' ? valor : Number(valor)
    if (!Number.isFinite(n)) return 'Escribe un número válido.'
    if (regla.tipo === 'entero' && !Number.isInteger(n)) return 'Escribe un número entero.'
    const min = regla.tipo === 'porcentaje' ? (regla.minimo ?? 0) : regla.minimo
    const max = regla.tipo === 'porcentaje' ? (regla.maximo ?? 100) : regla.maximo
    const sufijo = regla.tipo === 'porcentaje' ? ' %' : ''
    if (min !== undefined && n < min) return `El valor mínimo es ${min}${sufijo}.`
    if (max !== undefined && n > max) return `El valor máximo es ${max}${sufijo}.`
    return null
  }

  const texto = String(valor)
  if (regla.sinNumeros && /\d/.test(texto)) return 'Este campo no debe incluir números.'
  if (regla.soloDigitos && !/^\d+$/.test(texto)) return 'Solo debe incluir números.'
  if (regla.longitudMinima !== undefined && texto.length < regla.longitudMinima)
    return `Escribe al menos ${regla.longitudMinima} caracteres.`
  if (regla.longitudMaxima !== undefined && texto.length > regla.longitudMaxima)
    return `Escribe como máximo ${regla.longitudMaxima} caracteres.`
  if (regla.opciones && !regla.opciones.includes(texto)) return 'Elige una opción de la lista.'
  return null
}

/** Valida todos los campos a la vez y lanza un ErrorValidacion con un mensaje por campo. */
export function validarFormulario(reglas: ReglasFormulario, datos: Record<string, unknown>): void {
  const campos: Record<string, string> = {}
  for (const [nombre, regla] of Object.entries(reglas)) {
    const error = validarCampo(regla, datos[nombre])
    if (error) campos[nombre] = error
  }
  if (Object.keys(campos).length > 0) throw new ErrorValidacion(campos)
}

// ---------- Formularios del Caso C ----------

export const REGLAS_INICIO_SESION = {
  correo: { tipo: 'correo', etiqueta: 'Correo institucional', obligatorio: true, longitudMaxima: 120 },
  contrasena: { tipo: 'contrasena', etiqueta: 'Contraseña', obligatorio: true, longitudMinima: 8, longitudMaxima: 64 },
} as const satisfies ReglasFormulario

export const REGLAS_REGISTRO_SEMANAL = {
  semana: { tipo: 'entero', etiqueta: 'Semana', obligatorio: true, minimo: 1, maximo: 6 },
  asistencia: { tipo: 'porcentaje', etiqueta: 'Asistencia acumulada', obligatorio: true },
  entregas: { tipo: 'porcentaje', etiqueta: 'Entregas a tiempo', obligatorio: true },
  promedioParcial: { tipo: 'porcentaje', etiqueta: 'Promedio del parcial', obligatorio: true },
  parcialesReprobados: { tipo: 'entero', etiqueta: 'Parciales reprobados', obligatorio: true, minimo: 0, maximo: 6 },
  semanasSinEntregar: { tipo: 'entero', etiqueta: 'Semanas consecutivas sin entregar', obligatorio: true, minimo: 0, maximo: 6 },
} as const satisfies ReglasFormulario

export const TIPOS_INTERVENCION = ['Entrevista', 'Canalización', 'Asesoría académica', 'Seguimiento', 'Otro'] as const

export const ESTADOS_INTERVENCION = ['Pendiente', 'En seguimiento', 'Cerrada'] as const

export const REGLAS_INTERVENCION = {
  tipo: { tipo: 'seleccion', etiqueta: 'Tipo de intervención', obligatorio: true, opciones: TIPOS_INTERVENCION },
  nota: { tipo: 'area_texto', etiqueta: 'Nota del tutor', obligatorio: true, longitudMinima: 10, longitudMaxima: 1000 },
  fecha: { tipo: 'fecha', etiqueta: 'Fecha', obligatorio: true },
  estado: { tipo: 'seleccion', etiqueta: 'Estado', obligatorio: true, opciones: ESTADOS_INTERVENCION },
} as const satisfies ReglasFormulario

export const REGLAS_ESTUDIANTE = {
  nombres: {
    tipo: 'texto',
    etiqueta: 'Nombre(s)',
    obligatorio: true,
    longitudMinima: 2,
    longitudMaxima: 80,
    sinNumeros: true,
  },
  apellidos: {
    tipo: 'texto',
    etiqueta: 'Apellidos',
    obligatorio: true,
    longitudMinima: 2,
    longitudMaxima: 80,
    sinNumeros: true,
  },
  matricula: {
    tipo: 'texto',
    etiqueta: 'Número de control',
    obligatorio: true,
    longitudMinima: 5,
    longitudMaxima: 20,
    soloDigitos: true,
  },
  correo: { tipo: 'correo', etiqueta: 'Correo institucional', obligatorio: true, longitudMaxima: 120 },
  cuatrimestre: { tipo: 'seleccion', etiqueta: 'Cuatrimestre', obligatorio: true, opciones: ['1', '2', '3'] },
  grupo: { tipo: 'texto', etiqueta: 'Grupo', obligatorio: true, longitudMinima: 2, longitudMaxima: 10 },
  tutorId: { tipo: 'seleccion', etiqueta: 'Tutor asignado', obligatorio: true },
} as const satisfies ReglasFormulario

export const REGLAS_TUTOR = {
  nombre: {
    tipo: 'texto',
    etiqueta: 'Nombre completo',
    obligatorio: true,
    longitudMinima: 2,
    longitudMaxima: 120,
    sinNumeros: true,
  },
  correo: { tipo: 'correo', etiqueta: 'Correo institucional', obligatorio: true, longitudMaxima: 120 },
  contrasena: { tipo: 'contrasena', etiqueta: 'Contraseña inicial', obligatorio: true, longitudMinima: 8, longitudMaxima: 64 },
} as const satisfies ReglasFormulario
