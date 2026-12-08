import {
  normalizarEstadoIntervencion,
  type Alerta,
  type EntradaBitacora,
  type Estudiante,
  type Intervencion,
  type RegistroSemanal,
  type Sesion,
  type Tutor,
} from '../dominio/entidades'
import { ErrorAcceso, ErrorNoEncontrado, ErrorValidacion } from '../dominio/errores'
import type { MotorRiesgo, ResultadoRiesgo } from '../dominio/motor-riesgo'
import {
  validarFormulario,
  REGLAS_ESTUDIANTE,
  REGLAS_INICIO_SESION,
  REGLAS_INTERVENCION,
  REGLAS_REGISTRO_SEMANAL,
  REGLAS_TUTOR,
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

export interface DatosEstudiante {
  nombres: string
  apellidos: string
  matricula: string
  correo: string
  cuatrimestre: string | number
  grupo: string
  tutorId: string
}

export interface DatosIntervencion {
  tipo: string
  nota: string
  fecha?: string
  estado?: string
}

/** Duración de la sesión de demostración antes de caducar (8 horas). */
const SESION_MS = 8 * 60 * 60 * 1000
const MARCA_CADUCADA = 'utng-sesion-caducada'

function hoyISODate(): string {
  return new Date().toLocaleDateString('en-CA')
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

  function exigirTutor(sesion: Sesion, mensaje = 'Solo un tutor puede realizar esta acción.'): void {
    if (sesion.tutor.rol !== 'tutor') throw new ErrorAcceso(mensaje)
  }

  function exigirCoordinador(sesion: Sesion): void {
    if (sesion.tutor.rol !== 'coordinador') throw new ErrorAcceso('Solo la coordinación puede realizar esta acción.')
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

  async function validarTutorAsignable(sesion: Sesion, tutorId: string): Promise<void> {
    if (sesion.tutor.rol === 'tutor') {
      if (tutorId !== sesion.tutor.id)
        throw new ErrorValidacion({ tutorId: 'Solo puedes asignar estudiantes a tu propio grupo.' })
      return
    }
    const tutor = await d.tutores.obtener(tutorId).catch(() => null)
    if (!tutor || !tutor.activo)
      throw new ErrorValidacion({ tutorId: 'Elige un tutor activo de la lista.' })
  }

  async function validarUnicidadEstudiante(
    datos: { matricula: string; correo: string },
    excluirId?: string,
  ): Promise<void> {
    const todos = await d.estudiantes.listar({ incluirInactivos: true })
    const campos: Record<string, string> = {}
    if (todos.some((e) => e.id !== excluirId && e.matricula === datos.matricula))
      campos.matricula = 'Ya existe un estudiante con este número de control.'
    if (todos.some((e) => e.id !== excluirId && e.correo !== '' && e.correo === datos.correo.toLowerCase()))
      campos.correo = 'Ya existe un estudiante con este correo institucional.'
    if (Object.keys(campos).length > 0) throw new ErrorValidacion(campos)
  }

  /** Acumula los errores por campo de varias validaciones para mostrarlos todos a la vez (05). */
  async function acumularErrores(
    campos: Record<string, string>,
    accion: () => Promise<void> | void,
  ): Promise<void> {
    try {
      await accion()
    } catch (err) {
      if (err instanceof ErrorValidacion) Object.assign(campos, err.campos)
      else throw err
    }
  }

  function aEstudiante(datos: DatosEstudiante): Omit<Estudiante, 'id'> {
    const nombres = datos.nombres.trim()
    const apellidos = datos.apellidos.trim()
    return {
      matricula: datos.matricula.trim(),
      nombre: `${nombres} ${apellidos}`.trim(),
      apellidos,
      correo: datos.correo.trim().toLowerCase(),
      cuatrimestre: Number(datos.cuatrimestre) as 1 | 2 | 3,
      grupo: datos.grupo.trim().toUpperCase(),
      tutorId: datos.tutorId.trim(),
      activo: true,
    }
  }

  return {
    // ---------- Sesión ----------
    async iniciarSesion(datos: { correo: string; contrasena: string }): Promise<Sesion> {
      validarFormulario(REGLAS_INICIO_SESION, datos)
      const { tutor, token } = await d.tutores.verificarCredenciales(datos.correo.trim().toLowerCase(), datos.contrasena)
      const ahora = new Date()
      const sesion: Sesion = {
        tutor,
        token,
        iniciada: ahora.toISOString(),
        expira: new Date(ahora.getTime() + SESION_MS).toISOString(),
      }
      d.sesion.guardar(sesion)
      await d.bitacora.registrar({ tutorId: tutor.id, accion: 'inicio_sesion', detalle: {} })
      return sesion
    },

    obtenerSesion(): Sesion | null {
      const sesion = d.sesion.obtener()
      if (sesion?.expira && new Date(sesion.expira).getTime() <= Date.now()) {
        d.sesion.cerrar()
        try {
          sessionStorage.setItem(MARCA_CADUCADA, '1')
        } catch {
          /* sessionStorage no disponible: la sesión simplemente no existe */
        }
        return null
      }
      return sesion
    },

    /** ¿La sesión anterior terminó por caducidad? (para avisar en el login). */
    sesionCaducada(): boolean {
      try {
        return sessionStorage.getItem(MARCA_CADUCADA) === '1'
      } catch {
        return false
      }
    },

    limpiarAvisoCaducada(): void {
      try {
        sessionStorage.removeItem(MARCA_CADUCADA)
      } catch {
        /* sin sessionStorage no hay nada que limpiar */
      }
    },

    async cerrarSesion(): Promise<void> {
      const sesion = d.sesion.obtener()
      d.sesion.cerrar()
      if (sesion) {
        try {
          await d.bitacora.registrar({ tutorId: sesion.tutor.id, accion: 'cierre_sesion', detalle: {} })
        } catch {
          /* el cierre local ya ocurrió; la bitácora no debe bloquearlo */
        }
      }
    },

    // ---------- Estudiantes ----------
    /**
     * Lista con resumen. El coordinador recibe las filas SIN porcentaje ni
     * banda (resultado y último registro en null): no decide bajas (04/06).
     */
    async listarMisEstudiantes(sesion: Sesion, filtro?: { cuatrimestre?: number }): Promise<ResumenEstudiante[]> {
      const tutorId = sesion.tutor.rol === 'coordinador' ? undefined : sesion.tutor.id
      const estudiantes = await d.estudiantes.listar({ tutorId, cuatrimestre: filtro?.cuatrimestre })
      const esCoordinador = sesion.tutor.rol === 'coordinador'
      return Promise.all(
        estudiantes.map(async (estudiante) => {
          if (esCoordinador) return { estudiante, ultimoRegistro: null, resultado: null }
          const registros = await d.registros.listarPorEstudiante(estudiante.id)
          const ultimoRegistro = registros.at(-1) ?? null
          return { estudiante, ultimoRegistro, resultado: ultimoRegistro ? d.motor.evaluar(ultimoRegistro) : null }
        }),
      )
    },

    /** Tutor: solo a su grupo. Coordinador: a cualquier tutor activo (05-agregar). */
    async crearEstudiante(sesion: Sesion, datos: DatosEstudiante): Promise<Estudiante> {
      const nuevo = aEstudiante(datos)
      const campos: Record<string, string> = {}
      await acumularErrores(campos, () => validarFormulario(REGLAS_ESTUDIANTE, datos as unknown as Record<string, unknown>))
      await acumularErrores(campos, () => validarTutorAsignable(sesion, datos.tutorId))
      await acumularErrores(campos, () => validarUnicidadEstudiante(nuevo))
      if (Object.keys(campos).length > 0) throw new ErrorValidacion(campos)
      const creado = await d.estudiantes.guardar(nuevo)
      await d.bitacora.registrar({
        tutorId: sesion.tutor.id,
        accion: 'estudiante_registrado',
        estudianteId: creado.id,
        detalle: { cuatrimestre: creado.cuatrimestre, grupo: creado.grupo },
      })
      return creado
    },

    /** El número de control no se puede cambiar; un tutor no reasigna a otro tutor. */
    async actualizarEstudiante(sesion: Sesion, estudianteId: string, datos: DatosEstudiante): Promise<Estudiante> {
      const actual = await exigirAcceso(sesion, estudianteId)
      const cambios = aEstudiante(datos)
      const campos: Record<string, string> = {}
      await acumularErrores(campos, () => validarFormulario(REGLAS_ESTUDIANTE, datos as unknown as Record<string, unknown>))
      if (datos.matricula.trim() !== actual.matricula)
        campos.matricula = 'El número de control no se puede cambiar.'
      await acumularErrores(campos, () => validarTutorAsignable(sesion, datos.tutorId))
      await acumularErrores(campos, () => validarUnicidadEstudiante(cambios, estudianteId))
      if (Object.keys(campos).length > 0) throw new ErrorValidacion(campos)
      const actualizado = await d.estudiantes.actualizar(estudianteId, cambios)
      await d.bitacora.registrar({
        tutorId: sesion.tutor.id,
        accion: 'estudiante_actualizado',
        estudianteId,
        detalle: { cuatrimestre: actualizado.cuatrimestre, grupo: actualizado.grupo },
      })
      return actualizado
    },

    /** Desactivar (no es una baja académica): se conserva el historial. */
    async desactivarEstudiante(sesion: Sesion, estudianteId: string): Promise<Estudiante> {
      await exigirAcceso(sesion, estudianteId)
      const desactivado = await d.estudiantes.actualizar(estudianteId, { activo: false })
      await d.bitacora.registrar({
        tutorId: sesion.tutor.id,
        accion: 'estudiante_desactivado',
        estudianteId,
        detalle: {},
      })
      return desactivado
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

    /** Vista previa del simulador: evalúa con el Motor IA SIN guardar nada. */
    async evaluarSemana(
      sesion: Sesion,
      estudianteId: string,
      datos: Omit<RegistroSemanal, 'id' | 'estudianteId' | 'fecha'>,
    ): Promise<ResultadoRiesgo> {
      exigirTutor(sesion, 'El simulador solo lo usa el tutor del estudiante.')
      validarFormulario(REGLAS_REGISTRO_SEMANAL, datos as unknown as Record<string, unknown>)
      await exigirAcceso(sesion, estudianteId)
      return d.motor.evaluar({
        ...datos,
        id: '',
        estudianteId,
        fecha: new Date().toISOString(),
      })
    },

    /** RF1 + RF2: captura (o simula) la semana, evalúa y genera alerta si corresponde. */
    async registrarSemana(sesion: Sesion, estudianteId: string, datos: Omit<RegistroSemanal, 'id' | 'estudianteId' | 'fecha'>) {
      exigirTutor(sesion, 'El simulador solo lo usa el tutor del estudiante.')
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
      exigirTutor(sesion, 'Las alertas solo las consulta el tutor asignado.')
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
    async registrarIntervencion(sesion: Sesion, alertaId: string, datos: DatosIntervencion): Promise<Intervencion> {
      exigirTutor(sesion, 'Las intervenciones solo las gestiona el tutor.')
      const completos: DatosIntervencion = {
        fecha: hoyISODate(),
        estado: 'Pendiente',
        ...datos,
      }
      validarFormulario(REGLAS_INTERVENCION, completos as unknown as Record<string, unknown>)
      const alerta = await d.alertas.obtener(alertaId)
      await exigirAcceso(sesion, alerta.estudianteId)
      const intervencion = await d.intervenciones.guardar({
        alertaId,
        estudianteId: alerta.estudianteId,
        tutorId: sesion.tutor.id,
        tipo: datos.tipo,
        nota: datos.nota.trim(),
        fecha: completos.fecha ?? hoyISODate(),
        estado: normalizarEstadoIntervencion(completos.estado),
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

    /** Intervención ligada a un estudiante, con alerta relacionada opcional (05). */
    async registrarIntervencionEstudiante(
      sesion: Sesion,
      estudianteId: string,
      datos: DatosIntervencion & { alertaId?: string },
    ): Promise<Intervencion> {
      exigirTutor(sesion, 'Las intervenciones solo las gestiona el tutor.')
      const completos: DatosIntervencion = {
        fecha: hoyISODate(),
        estado: 'Pendiente',
        ...datos,
      }
      validarFormulario(REGLAS_INTERVENCION, completos as unknown as Record<string, unknown>)
      await exigirAcceso(sesion, estudianteId)
      let alertaId = ''
      if (datos.alertaId) {
        const alerta = await d.alertas.obtener(datos.alertaId)
        if (alerta.estudianteId !== estudianteId)
          throw new ErrorValidacion({ alertaId: 'La alerta no pertenece a este estudiante.' })
        alertaId = alerta.id
      }
      const intervencion = await d.intervenciones.guardar({
        alertaId,
        estudianteId,
        tutorId: sesion.tutor.id,
        tipo: datos.tipo,
        nota: datos.nota.trim(),
        fecha: completos.fecha ?? hoyISODate(),
        estado: normalizarEstadoIntervencion(completos.estado),
      })
      if (alertaId) await d.alertas.cambiarEstado(alertaId, 'en_seguimiento')
      await d.bitacora.registrar({
        tutorId: sesion.tutor.id,
        accion: 'intervencion_registrada',
        estudianteId,
        ...(alertaId ? { alertaId } : {}),
        detalle: { tipo: datos.tipo },
      })
      return intervencion
    },

    async listarIntervenciones(sesion: Sesion): Promise<Intervencion[]> {
      exigirTutor(sesion, 'Las intervenciones solo las gestiona el tutor.')
      return d.intervenciones.listar({ tutorId: sesion.tutor.id })
    },

    async obtenerIntervencion(sesion: Sesion, intervencionId: string): Promise<Intervencion> {
      exigirTutor(sesion, 'Las intervenciones solo las gestiona el tutor.')
      const intervencion = await d.intervenciones.obtener(intervencionId)
      await exigirAcceso(sesion, intervencion.estudianteId)
      return intervencion
    },

    async actualizarIntervencion(sesion: Sesion, intervencionId: string, datos: DatosIntervencion): Promise<Intervencion> {
      exigirTutor(sesion, 'Las intervenciones solo las gestiona el tutor.')
      const completos: DatosIntervencion = { fecha: hoyISODate(), estado: 'Pendiente', ...datos }
      validarFormulario(REGLAS_INTERVENCION, completos as unknown as Record<string, unknown>)
      const actual = await d.intervenciones.obtener(intervencionId)
      await exigirAcceso(sesion, actual.estudianteId)
      const actualizada = await d.intervenciones.actualizar(intervencionId, {
        tipo: datos.tipo,
        nota: datos.nota.trim(),
        fecha: completos.fecha ?? hoyISODate(),
        estado: normalizarEstadoIntervencion(completos.estado),
      })
      await d.bitacora.registrar({
        tutorId: sesion.tutor.id,
        accion: 'intervencion_registrada',
        estudianteId: actual.estudianteId,
        ...(actual.alertaId ? { alertaId: actual.alertaId } : {}),
        detalle: { tipo: datos.tipo, edicion: true },
      })
      return actualizada
    },

    async marcarAlertaAtendida(sesion: Sesion, alertaId: string): Promise<Alerta> {
      exigirTutor(sesion, 'Las alertas solo las gestiona el tutor asignado.')
      const alerta = await d.alertas.obtener(alertaId)
      await exigirAcceso(sesion, alerta.estudianteId)
      return d.alertas.cambiarEstado(alertaId, 'atendida')
    },

    // ---------- Tutores (solo coordinación) ----------
    async listarTutores(sesion: Sesion): Promise<Tutor[]> {
      exigirCoordinador(sesion)
      return d.tutores.listar()
    },

    async crearTutor(sesion: Sesion, datos: { nombre: string; correo: string; contrasena: string }): Promise<Tutor> {
      exigirCoordinador(sesion)
      validarFormulario(REGLAS_TUTOR, datos as unknown as Record<string, unknown>)
      const correo = datos.correo.trim().toLowerCase()
      const tutores = await d.tutores.listar()
      if (tutores.some((t) => t.correo === correo))
        throw new ErrorValidacion({ correo: 'Ya existe una cuenta con este correo.' })
      return d.tutores.guardar({
        nombre: datos.nombre.trim(),
        correo,
        rol: 'tutor',
        activo: true,
        contrasena: datos.contrasena,
      })
    },

    async desactivarTutor(sesion: Sesion, tutorId: string): Promise<Tutor> {
      exigirCoordinador(sesion)
      if (tutorId === sesion.tutor.id)
        throw new ErrorValidacion({ tutorId: 'No puedes desactivar tu propia cuenta.' })
      await d.tutores.obtener(tutorId)
      return d.tutores.actualizar(tutorId, { activo: false })
    },

    async reactivarTutor(sesion: Sesion, tutorId: string): Promise<Tutor> {
      exigirCoordinador(sesion)
      await d.tutores.obtener(tutorId)
      return d.tutores.actualizar(tutorId, { activo: true })
    },

    // ---------- Bitácora (RF4) ----------
    async consultarBitacora(sesion: Sesion, filtro?: { estudianteId?: string }): Promise<EntradaBitacora[]> {
      exigirCoordinador(sesion)
      if (filtro?.estudianteId) await exigirAcceso(sesion, filtro.estudianteId)
      return d.bitacora.listar({ estudianteId: filtro?.estudianteId })
    },
  }
}

export type CasosUso = ReturnType<typeof crearCasosUso>

// Reexportado para que las pantallas no necesiten importar el error de dominio.
export { ErrorNoEncontrado }
