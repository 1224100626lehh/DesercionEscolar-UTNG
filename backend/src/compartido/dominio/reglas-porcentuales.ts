/**
 * Reglas porcentuales del Caso C (idénticas a `src/dominio/reglas.ts` del frontend).
 * ÚNICA fuente de verdad del backend: ningún módulo escribe estos números a mano.
 */
export const SEMANA_MINIMA = 1;
export const SEMANA_MAXIMA = 6;
export const CUATRIMESTRES_CUBIERTOS = [1, 2, 3] as const;

export const UMBRAL_DERECHO_EVALUACION = 85;
export const LIMITE_FUERA_DE_RIESGO = 80;
export const LIMITE_RIESGO_MEDIO = 60;

/** Regla proposicional G ≡ (A ∧ P) ∨ T */
export const UMBRAL_ASISTENCIA_A = 70;
export const MINIMO_PARCIALES_REPROBADOS_P = 2;
export const SEMANAS_SIN_ENTREGAR_T = 3;
export const CALIFICACION_APROBATORIA = 70;

/** Pesos del porcentaje global (mismos que el Motor IA del frontend). */
export const PESOS = { asistencia: 0.4, entregas: 0.3, promedio: 0.3 } as const;

export const VERSION_MODELO = 'reglas-v1';

export type NivelRiesgo = 'FUERA_DE_RIESGO' | 'RIESGO_MEDIO' | 'RIESGO_ALTO';

export function limitarPorcentaje(valor: number): number {
  if (!Number.isFinite(valor)) return 0;
  return Math.round(Math.min(100, Math.max(0, valor)) * 10) / 10;
}

export function clasificarRiesgo(porcentaje: number): NivelRiesgo {
  const p = limitarPorcentaje(porcentaje);
  if (p >= LIMITE_FUERA_DE_RIESGO) return 'FUERA_DE_RIESGO';
  if (p >= LIMITE_RIESGO_MEDIO) return 'RIESGO_MEDIO';
  return 'RIESGO_ALTO';
}

export function tieneDerechoEvaluacion(porcentaje: number): boolean {
  return limitarPorcentaje(porcentaje) >= UMBRAL_DERECHO_EVALUACION;
}

export function formatearPorcentaje(valor: number): string {
  return `${limitarPorcentaje(valor).toLocaleString('es-MX', { maximumFractionDigits: 1 })} %`;
}
