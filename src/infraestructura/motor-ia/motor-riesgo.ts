import type { EvaluacionLogica, Factor, RegistroSemanal } from '../../dominio/entidades'
import type { MotorRiesgo, ResultadoRiesgo } from '../../dominio/motor-riesgo'
import {
  CALIFICACION_APROBATORIA,
  MINIMO_PARCIALES_REPROBADOS_P,
  SEMANAS_SIN_ENTREGAR_T,
  UMBRAL_ASISTENCIA_A,
  UMBRAL_DERECHO_EVALUACION,
  VERSION_MODELO,
  clasificarRiesgo,
  formatearPorcentaje,
  generaAlerta,
  limitarPorcentaje,
  tieneDerechoEvaluacion,
} from '../../dominio/reglas'

/**
 * Motor IA del Caso C (agente 08-motor-ia). Implementa el contrato `MotorRiesgo`
 * del Arquitecto usando únicamente las constantes de `dominio/reglas.ts`.
 *
 * Porcentaje global = cumplimiento compuesto ponderado (0 %–100 %):
 *   asistencia 40 % + entregas a tiempo 30 % + promedio del parcial 30 %
 *
 * Regla proposicional de respaldo: G ≡ (A ∧ P) ∨ T
 *   A: asistencia < 70 % · P: ≥ 2 parciales reprobados · T: ≥ 3 semanas sin entregar
 * Se genera alerta si el nivel es medio/alto O si G es verdadera.
 * El derecho a evaluación (≥ 85 % de asistencia) es independiente de la banda.
 */

const PESOS = { asistencia: 0.4, entregas: 0.3, promedioParcial: 0.3 } as const

export function evaluarLogica(registro: RegistroSemanal): EvaluacionLogica {
  const A = registro.asistencia < UMBRAL_ASISTENCIA_A
  const P = registro.parcialesReprobados >= MINIMO_PARCIALES_REPROBADOS_P
  const T = registro.semanasSinEntregar >= SEMANAS_SIN_ENTREGAR_T
  return { A, P, T, G: (A && P) || T }
}

function descripcionAsistencia(valor: number): string {
  const base = `Asistencia acumulada de ${formatearPorcentaje(valor)}`
  if (valor < UMBRAL_ASISTENCIA_A)
    return `${base}, por debajo del ${UMBRAL_ASISTENCIA_A} % (proposición A) y del ${UMBRAL_DERECHO_EVALUACION} % para el derecho a evaluación`
  if (valor < UMBRAL_DERECHO_EVALUACION)
    return `${base}, por debajo del ${UMBRAL_DERECHO_EVALUACION} % requerido para el derecho a evaluación`
  return base
}

function descripcionEntregas(valor: number): string {
  return valor < 60
    ? `Entregas a tiempo de ${formatearPorcentaje(valor)} en las últimas semanas`
    : `Entregas a tiempo de ${formatearPorcentaje(valor)}`
}

function descripcionPromedio(valor: number): string {
  return valor < CALIFICACION_APROBATORIA
    ? `Promedio del parcial de ${formatearPorcentaje(valor)}, por debajo del ${CALIFICACION_APROBATORIA} % aprobatorio`
    : `Promedio del parcial de ${formatearPorcentaje(valor)}`
}

/** Factores explicables (RNF2): ordenados por influencia sobre el porcentaje global. */
export function calcularFactores(registro: RegistroSemanal): Factor[] {
  const deficit = (valor: number, peso: number) => peso * (100 - valor)
  const contribuciones: Factor[] = [
    { variable: 'asistencia', valor: registro.asistencia, peso: 0, descripcion: descripcionAsistencia(registro.asistencia) },
    { variable: 'entregas', valor: registro.entregas, peso: 0, descripcion: descripcionEntregas(registro.entregas) },
    { variable: 'promedioParcial', valor: registro.promedioParcial, peso: 0, descripcion: descripcionPromedio(registro.promedioParcial) },
  ]
  const totalDeficit =
    deficit(registro.asistencia, PESOS.asistencia) +
    deficit(registro.entregas, PESOS.entregas) +
    deficit(registro.promedioParcial, PESOS.promedioParcial)
  for (const f of contribuciones) {
    const c = deficit(f.valor, PESOS[f.variable])
    // Influencia = proporción del déficit total que explica esta variable (0–1).
    f.peso = totalDeficit > 0 ? Math.round((c / totalDeficit) * 1000) / 1000 : 0
  }
  return contribuciones.sort((a, b) => b.peso - a.peso)
}

export const motorRiesgo: MotorRiesgo = {
  evaluar(registro: RegistroSemanal): ResultadoRiesgo {
    const porcentaje = limitarPorcentaje(
      registro.asistencia * PESOS.asistencia +
        registro.entregas * PESOS.entregas +
        registro.promedioParcial * PESOS.promedioParcial,
    )
    const nivel = clasificarRiesgo(porcentaje)
    const logica = evaluarLogica(registro)
    return {
      porcentaje,
      nivel,
      // Indicador independiente de la banda: un 82 % está fuera de riesgo pero sin derecho.
      derechoEvaluacion: tieneDerechoEvaluacion(registro.asistencia),
      logica,
      generaAlerta: generaAlerta(nivel) || logica.G,
      factores: calcularFactores(registro),
      versionModelo: VERSION_MODELO,
    }
  },
}
