import type { EvaluacionLogica, Factor, RegistroSemanal } from './entidades'
import type { NivelRiesgo } from './reglas'

/**
 * Contrato del Motor IA (lo implementa el agente 08-motor-ia en
 * `src/infraestructura/motor-ia/`). Debe usar las constantes de `reglas.ts`.
 */
export interface ResultadoRiesgo {
  porcentaje: number // 0–100, cumplimiento académico compuesto
  nivel: NivelRiesgo
  derechoEvaluacion: boolean // asistencia ≥ 85 %
  logica: EvaluacionLogica // G ≡ (A ∧ P) ∨ T
  /** true si nivel es medio/alto o si G es verdadera. */
  generaAlerta: boolean
  /** Factores ordenados de mayor a menor influencia, en lenguaje claro (RNF2). */
  factores: Factor[]
  versionModelo: string
}

export interface MotorRiesgo {
  evaluar(registro: RegistroSemanal): ResultadoRiesgo
}
