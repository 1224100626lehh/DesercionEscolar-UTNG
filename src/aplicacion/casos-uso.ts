import type { Alerta, EntradaBitacora, Estudiante, Intervencion, RegistroSemanal, Sesion, Tutor } from '../dominio/entidades'
import { ErrorAcceso } from '../dominio/errores'
import type { MotorRiesgo, ResultadoRiesgo } from '../dominio/motor-riesgo'
import {
  validarFormulario,
  REGLAS_INICIO_SESION,
  REGLAS_INTERVENCION,
  REGLAS_REGISTRO_SEMANAL,
} from '../dominio/reglas-campos'
import { UMBRAL_DERECHO_EVALUACION } from '../dominio/reglas'
import type {
  RepositorioAlertas,
  RepositorioBitacora,
  RepositorioEstudiantes,
  RepositorioIntervenciones,
  RepositorioRegistros,
  RepositorioSesion,
  RepositorioTutores,
} from '../dominio/repositorios'

export interface Dependencias {
  tutores: RepositorioTutores
  estudiantes: RepositorioEstudiantes
  registros: RepositorioRegistros
  alertas: RepositorioAlertas
  bitacora: RepositorioBitacora
  intervenciones: RepositorioIntervenciones
  sesion: RepositorioSesion
  motor: MotorRiesgo
}

/** Fila del tablero: estudiante + su última evaluación (si ya tiene registros). */
export interface ResumenEstudiante {
  estudiante: Estudiante
  ultimoRegistro: RegistroSemanal | null
  resultado: ResultadoRiesgo | null
}

/**
 * Casos de uso: una función por acción del usuario.
 * Las pantallas SOLO llaman a estas funciones, nunca a los repositorios.
 */
export function crearCasosUso(d: Dependencias) {
  /** RNF1: el coordinador ve todo; el tutor solo a sus estudiantes. */
  async function exigirAcceso(sesion: Sesion, estudianteId: string): Promise<Estudiante> {
    const estudiante = await d.estudiantes.obtener(estudianteId)
    if (sesion.tutor.rol !== 'coordinador' && estudiante.tutorId !== sesion.tutor.id) throw new ErrorAcceso()
    return estudiante
  }

  async function evaluarYAlertar(sesion: Sesion, estudiante: Estudiante, registro: RegistroSemanal) {
    const resultado = d.motor.evaluar(registro)
    let alerta: Alerta | null = null
    if (resultado.generaAlerta) {
      alerta = await d.alertas.guardar({
        estudianteId: estudiante.id,
        tutorId: estudiante.tutorId,
        semana: registro.semana,
        porcentaje: resultado.porcentaje,
        nivel: resultado.nivel,
        derechoEvaluacion: resultado.derechoEvaluacion,
        logica: resultado.logica,
        factores: resultado.factores,
        estado: 'nueva',
        versionModelo: resultado.versionModelo,
        fecha: new Date().toISOString(),
      })
      // RF4: trazabilidad de cada alerta emitida
      await d.bitacora.registrar({
        tutorId: sesion.tutor.id,
        accion: 'alerta_generada',
        estudianteId: estudiante.id,
        alertaId: alerta.id,
        detalle: {
          semana: registro.semana,
          asistencia: registro.asistencia,
          entregas: registro.entregas,
          promedioParcial: registro.promedioParcial,
          porcentaje: resultado.porcentaje,
          nivel: resultado.nivel,
          G: resultado.logica.G,
          umbralDerechoEvaluacion: UMBRAL_DERECHO_EVALUACION,
          versionModelo: resultado.versionModelo,
        },
      })
    }
    return { resultado, alerta }
  }

  return {
    // ---------- Sesión ----------
    async iniciarSesion(datos: { correo: string; contrasena: string }): Promise<Sesion> {
      validarFormulario(REGLAS_INICIO_SESION, datos)
      const { tutor, token } = await d.tutores.verificarCredenciales(datos.correo.trim().toLowerCase(), datos.contrasena)
      const sesion: Sesion = { tutor, token, iniciada: new Date().toISOString() }
      d.sesion.guardar(sesion)
      await d.bitacora.registrar({ tutorId: tutor.id, accion: 'inicio_sesion', detalle: {} })
      return sesion
    },

    obtenerSesion(): Sesion | null {
      return d.sesion.obtener()
    },

    cerrarSesion(): void {
      d.sesion.cerrar()
    },

    // ---------- Estudiantes ----------
    async listarMisEstudiantes(sesion: Sesion, filtro?: { cuatrimestre?: number }): Promise<ResumenEstudiante[]> {
      const tutorId = sesion.tutor.rol === 'coordinador' ? undefined : sesion.tutor.id
      const estudiantes = await d.estudiantes.listar({ tutorId, cuatrimestre: filtro?.cuatrimestre })
      return Promise.all(
        estudiantes.map(async (estudiante) => {
          const registros = await d.registros.listarPorEstudiante(estudiante.id)
          const ultimoRegistro = registros.at(-1) ?? null
          return { estudiante, ultimoRegistro, resultado: ultimoRegistro ? d.motor.evaluar(ultimoRegistro) : null }
        }),
      )
    },

    /** RF3: evolución semana a semana de un estudiante. */
    async consultarHistorial(sesion: Sesion, estudianteId: string) {
      const estudiante = await exigirAcceso(sesion, estudianteId)
      const registros = await d.registros.listarPorEstudiante(estudianteId)
      const [alertas, intervenciones] = await Promise.all([
        d.alertas.listar({ estudianteId }),
        d.intervenciones.listarPorEstudiante(estudianteId),
      ])
      return {
        estudiante,
        evolucion: registros.map((registro) => ({ registro, resultado: d.motor.evaluar(registro) })),
        alertas,
        intervenciones,
      }
    },

    /** RF1 + RF2: captura (o simula) la semana, evalúa y genera alerta si corresponde. */
    async registrarSemana(sesion: Sesion, estudianteId: string, datos: Omit<RegistroSemanal, 'id' | 'estudianteId' | 'fecha'>) {
      validarFormulario(REGLAS_REGISTRO_SEMANAL, datos as unknown as Record<string, unknown>)
      const estudiante = await exigirAcceso(sesion, estudianteId)
      const registro = await d.registros.guardar({ ...datos, estudianteId, fecha: new Date().toISOString() })
      await d.bitacora.registrar({
        tutorId: sesion.tutor.id,
        accion: 'registro_capturado',
        estudianteId,
        detalle: { semana: registro.semana },
      })
      return evaluarYAlertar(sesion, estudiante, registro)
    },

    // ---------- Alertas ----------
    async listarAlertas(sesion: Sesion, filtro?: { semana?: number }): Promise<Alerta[]> {
      const tutorId = sesion.tutor.rol === 'coordinador' ? undefined : sesion.tutor.id
      return d.alertas.listar({ tutorId, semana: filtro?.semana })
    },

    async consultarAlerta(sesion: Sesion, alertaId: string) {
      const alerta = await d.alertas.obtener(alertaId)
      const estudiante = await exigirAcceso(sesion, alerta.estudianteId)
      await d.bitacora.registrar({
        tutorId: sesion.tutor.id,
        accion: 'alerta_consultada',
        estudianteId: estudiante.id,
        alertaId,
        detalle: {},
      })
      const intervenciones = await d.intervenciones.listarPorAlerta(alertaId)
      return { alerta, estudiante, intervenciones }
    },

    /** La decisión es del tutor: el sistema solo registra lo que hizo. */
    async registrarIntervencion(sesion: Sesion, alertaId: string, datos: { tipo: string; nota: string }): Promise<Intervencion> {
      validarFormulario(REGLAS_INTERVENCION, datos)
      const alerta = await d.alertas.obtener(alertaId)
      await exigirAcceso(sesion, alerta.estudianteId)
      const intervencion = await d.intervenciones.guardar({
        alertaId,
        estudianteId: alerta.estudianteId,
        tutorId: sesion.tutor.id,
        tipo: datos.tipo,
        nota: datos.nota.trim(),
      })
      await d.alertas.cambiarEstado(alertaId, 'en_seguimiento')
      await d.bitacora.registrar({
        tutorId: sesion.tutor.id,
        accion: 'intervencion_registrada',
        estudianteId: alerta.estudianteId,
        alertaId,
        detalle: { tipo: datos.tipo },
      })
      return intervencion
    },

    async marcarAlertaAtendida(sesion: Sesion, alertaId: string): Promise<Alerta> {
      const alerta = await d.alertas.obtener(alertaId)
      await exigirAcceso(sesion, alerta.estudianteId)
      return d.alertas.cambiarEstado(alertaId, 'atendida')
    },

    // ---------- Bitácora (RF4) ----------
    async consultarBitacora(sesion: Sesion, filtro?: { estudianteId?: string }): Promise<EntradaBitacora[]> {
      if (filtro?.estudianteId) await exigirAcceso(sesion, filtro.estudianteId)
      const tutorId = sesion.tutor.rol === 'coordinador' ? undefined : sesion.tutor.id
      return d.bitacora.listar({ tutorId, estudianteId: filtro?.estudianteId })
    },

    async listarTutores(sesion: Sesion): Promise<Tutor[]> {
      if (sesion.tutor.rol !== 'coordinador') throw new ErrorAcceso()
      return d.tutores.listar()
    },
  }
}

export type CasosUso = ReturnType<typeof crearCasosUso>
