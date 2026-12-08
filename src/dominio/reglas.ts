/**
 * Reglas de negocio porcentuales del Caso C.
 * ÚNICA fuente de verdad: ningún otro archivo escribe estos números a mano.
 */

export const SEMANA_MINIMA = 1
export const SEMANA_MAXIMA = 6
export const CUATRIMESTRES_CUBIERTOS = [1, 2, 3] as const

/** Mínimo institucional para conservar el derecho a evaluación. */
export const UMBRAL_DERECHO_EVALUACION = 85

/** Límites inferiores (inclusive) de cada banda de riesgo. */
export const LIMITE_FUERA_DE_RIESGO = 80
export const LIMITE_RIESGO_MEDIO = 60

/** Umbrales de la regla proposicional G ≡ (A ∧ P) ∨ T. */
export const UMBRAL_ASISTENCIA_A = 70 // A: asistencia < 70 %
export const MINIMO_PARCIALES_REPROBADOS_P = 2 // P: ≥ 2 parciales reprobados
export const SEMANAS_SIN_ENTREGAR_T = 3 // T: 3 semanas consecutivas sin entregar

/** Calificación mínima aprobatoria expresada en porcentaje (7.0 / 10). */
export const CALIFICACION_APROBATORIA = 70

export const VERSION_MODELO = 'reglas-v1'

export type NivelRiesgo = 'fuera_de_riesgo' | 'riesgo_medio' | 'riesgo_alto'

export const ETIQUETA_NIVEL: Record<NivelRiesgo, string> = {
  fuera_de_riesgo: 'Fuera de riesgo',
  riesgo_medio: 'Riesgo medio',
  riesgo_alto: 'Riesgo alto',
}

/** Recorta cualquier número al rango 0–100 y lo redondea a un decimal. */
export function limitarPorcentaje(valor: number): number {
  if (!Number.isFinite(valor)) return 0
  return Math.round(Math.min(100, Math.max(0, valor)) * 10) / 10
}

export function clasificarRiesgo(porcentaje: number): NivelRiesgo {
  const p = limitarPorcentaje(porcentaje)
  if (p >= LIMITE_FUERA_DE_RIESGO) return 'fuera_de_riesgo'
  if (p >= LIMITE_RIESGO_MEDIO) return 'riesgo_medio'
  return 'riesgo_alto'
}

export function generaAlerta(nivel: NivelRiesgo): boolean {
  return nivel !== 'fuera_de_riesgo'
}

export function tieneDerechoEvaluacion(porcentajeAsistencia: number): boolean {
  return limitarPorcentaje(porcentajeAsistencia) >= UMBRAL_DERECHO_EVALUACION
}

export function formatearPorcentaje(valor: number): string {
  return `${limitarPorcentaje(valor).toLocaleString('es-MX', { maximumFractionDigits: 1 })} %`
}
