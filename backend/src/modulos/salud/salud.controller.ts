import { Controller, Get, Inject, Optional } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { SkipThrottle } from '@nestjs/throttler';
import type { SondaBaseDatos } from '../../compartido/dominio/puertos';
import {
  CUATRIMESTRES_CUBIERTOS,
  LIMITE_FUERA_DE_RIESGO,
  LIMITE_RIESGO_MEDIO,
  MINIMO_PARCIALES_REPROBADOS_P,
  PESOS,
  SEMANAS_SIN_ENTREGAR_T,
  SEMANA_MAXIMA,
  SEMANA_MINIMA,
  UMBRAL_ASISTENCIA_A,
  UMBRAL_DERECHO_EVALUACION,
  VERSION_MODELO,
} from '../../compartido/dominio/reglas-porcentuales';
import {
  REGLAS_ESTUDIANTE,
  REGLAS_INTERVENCION,
  REGLAS_LOGIN,
  REGLAS_REGISTRO_SEMANAL,
  type ReglasFormulario,
} from '../../compartido/dominio/reglas-campos';
import { SONDA_BASE_DATOS } from '../../compartido/dominio/tokens';

const inicio = Date.now();

/** Convierte las reglas a JSON (las RegExp viajan como texto). */
function serializar(reglas: ReglasFormulario) {
  return Object.fromEntries(
    Object.entries(reglas).map(([campo, r]) => [
      campo,
      { ...r, patrones: r.patrones?.map((p) => ({ ...p, regex: p.regex.source })) },
    ]),
  );
}

@ApiTags('Sistema')
@Controller()
export class SaludController {
  constructor(@Optional() @Inject(SONDA_BASE_DATOS) private readonly sonda?: SondaBaseDatos) {}

  @Get('salud')
  @SkipThrottle()
  @ApiOperation({ summary: 'Estado de la API y de la base de datos' })
  @ApiOkResponse({ description: '{ estado, baseDatos, version, activoDesdeSegundos, fecha }' })
  async salud() {
    // Mientras 03a no registre la sonda de Prisma, se informa "no_configurada".
    const baseDatos = this.sonda ? await this.sonda.verificar().catch(() => 'sin_conexion' as const) : 'no_configurada';
    return {
      estado: baseDatos === 'sin_conexion' ? 'degradado' : 'ok',
      baseDatos,
      version: process.env.npm_package_version ?? '0.1.0',
      versionModelo: VERSION_MODELO,
      activoDesdeSegundos: Math.round((Date.now() - inicio) / 1000),
      fecha: new Date().toISOString(),
    };
  }

  @Get('reglas')
  @ApiOperation({ summary: 'Reglas porcentuales y tabla de campos compartidas con el frontend' })
  reglas() {
    return {
      porcentajes: {
        fueraDeRiesgo: { desde: LIMITE_FUERA_DE_RIESGO, hasta: 100 },
        riesgoMedio: { desde: LIMITE_RIESGO_MEDIO, hasta: LIMITE_FUERA_DE_RIESGO - 1 },
        riesgoAlto: { desde: 0, hasta: LIMITE_RIESGO_MEDIO - 1 },
        umbralDerechoEvaluacion: UMBRAL_DERECHO_EVALUACION,
        pesos: PESOS,
      },
      reglaLogica: {
        expresion: 'G ≡ (A ∧ P) ∨ T',
        A: `asistencia < ${UMBRAL_ASISTENCIA_A} %`,
        P: `parciales reprobados ≥ ${MINIMO_PARCIALES_REPROBADOS_P}`,
        T: `semanas consecutivas sin entregar ≥ ${SEMANAS_SIN_ENTREGAR_T}`,
      },
      semanas: { desde: SEMANA_MINIMA, hasta: SEMANA_MAXIMA },
      cuatrimestres: CUATRIMESTRES_CUBIERTOS,
      versionModelo: VERSION_MODELO,
      formularios: {
        login: serializar(REGLAS_LOGIN),
        estudiante: serializar(REGLAS_ESTUDIANTE),
        registroSemanal: serializar(REGLAS_REGISTRO_SEMANAL),
        intervencion: serializar(REGLAS_INTERVENCION),
      },
    };
  }
}
