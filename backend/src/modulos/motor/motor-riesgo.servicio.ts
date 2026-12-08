import { Injectable } from '@nestjs/common';
import type { EvaluacionLogica, Factor } from '../../compartido/dominio/entidades';
import type { EntradaMotor, MotorRiesgo, ResultadoRiesgo } from '../../compartido/dominio/puertos';
import {
  CALIFICACION_APROBATORIA,
  MINIMO_PARCIALES_REPROBADOS_P,
  PESOS,
  SEMANAS_SIN_ENTREGAR_T,
  UMBRAL_ASISTENCIA_A,
  UMBRAL_DERECHO_EVALUACION,
  VERSION_MODELO,
  clasificarRiesgo,
  formatearPorcentaje,
  limitarPorcentaje,
  tieneDerechoEvaluacion,
} from '../../compartido/dominio/reglas-porcentuales';

/**
 * Motor IA del backend (integración del motor, agente 05). Misma fórmula que el
 * Motor IA del frontend para que ambos den el MISMO resultado:
 *   global = asistencia·0.4 + entregas·0.3 + promedio·0.3
 *   G ≡ (A ∧ P) ∨ T — A: asistencia < 70 %, P: ≥ 2 parciales reprobados, T: ≥ 3 semanas sin entregar
 * Si P o T no tienen dato (null), la proposición se evalúa como falsa (no se inventa).
 */
@Injectable()
export class MotorRiesgoServicio implements MotorRiesgo {
  evaluar(entrada: EntradaMotor): ResultadoRiesgo {
    const asistencia = limitarPorcentaje(entrada.asistenciaPct);
    const entregas = limitarPorcentaje(entrada.entregasPct);
    const promedio = limitarPorcentaje(entrada.promedioPct);

    const porcentajeGlobal = limitarPorcentaje(
      asistencia * PESOS.asistencia + entregas * PESOS.entregas + promedio * PESOS.promedio,
    );
    const nivelRiesgo = clasificarRiesgo(porcentajeGlobal);
    const logica = this.evaluarLogica(asistencia, entrada.parcialesReprobados, entrada.semanasSinEntregar);

    return {
      porcentajeGlobal,
      nivelRiesgo,
      derechoEvaluacion: tieneDerechoEvaluacion(asistencia),
      logica,
      generaAlerta: nivelRiesgo !== 'FUERA_DE_RIESGO' || logica.G,
      factores: this.factores(asistencia, entregas, promedio),
      versionModelo: VERSION_MODELO,
    };
  }

  evaluarLogica(asistencia: number, reprobados: number | null, sinEntregar: number | null): EvaluacionLogica {
    const A = asistencia < UMBRAL_ASISTENCIA_A;
    const P = reprobados !== null && reprobados >= MINIMO_PARCIALES_REPROBADOS_P;
    const T = sinEntregar !== null && sinEntregar >= SEMANAS_SIN_ENTREGAR_T;
    return { A, P, T, G: (A && P) || T };
  }

  /** RNF2: influencia = parte del déficit total que explica cada variable. */
  private factores(asistencia: number, entregas: number, promedio: number): Factor[] {
    const lista: Factor[] = [
      { variable: 'asistencia', valor: asistencia, peso: 0, descripcion: this.textoAsistencia(asistencia) },
      { variable: 'entregas', valor: entregas, peso: 0, descripcion: `Entregas a tiempo de ${formatearPorcentaje(entregas)}` },
      {
        variable: 'promedio',
        valor: promedio,
        peso: 0,
        descripcion:
          promedio < CALIFICACION_APROBATORIA
            ? `Promedio del parcial de ${formatearPorcentaje(promedio)}, por debajo del ${CALIFICACION_APROBATORIA} % aprobatorio`
            : `Promedio del parcial de ${formatearPorcentaje(promedio)}`,
      },
    ];
    const deficit = (f: Factor) => PESOS[f.variable] * (100 - f.valor);
    const total = lista.reduce((s, f) => s + deficit(f), 0);
    for (const f of lista) f.peso = total > 0 ? Math.round((deficit(f) / total) * 1000) / 1000 : 0;
    return lista.sort((a, b) => b.peso - a.peso);
  }

  private textoAsistencia(valor: number): string {
    const base = `Asistencia acumulada de ${formatearPorcentaje(valor)}`;
    if (valor < UMBRAL_ASISTENCIA_A)
      return `${base}, por debajo del ${UMBRAL_ASISTENCIA_A} % y del ${UMBRAL_DERECHO_EVALUACION} % para el derecho a evaluación`;
    if (valor < UMBRAL_DERECHO_EVALUACION)
      return `${base}, por debajo del ${UMBRAL_DERECHO_EVALUACION} % requerido para el derecho a evaluación`;
    return base;
  }
}
