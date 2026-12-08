import { crearCasosUso, type Dependencias } from '../aplicacion/casos-uso'
import type { MotorRiesgo } from '../dominio/motor-riesgo'
import * as api from './api/repositorios-api'
import * as local from './local/repositorios-locales'
import { motorRiesgo } from './motor-ia/motor-riesgo'

/**
 * Punto único donde se arman las dependencias.
 * - Sin `VITE_API_URL`: datos simulados en localStorage (modo actual).
 * - Con `VITE_API_URL`: API real del backend, sin cambiar ninguna pantalla.
 */

/** Motor IA publicado por el agente 08-motor-ia (`src/infraestructura/motor-ia/`). */
let motorActual: MotorRiesgo = motorRiesgo
const motor: MotorRiesgo = { evaluar: (registro) => motorActual.evaluar(registro) }

export function registrarMotor(nuevo: MotorRiesgo): void {
  motorActual = nuevo
}

const usarApi = Boolean(import.meta.env.VITE_API_URL)

const dependencias: Dependencias = usarApi
  ? {
      tutores: api.tutoresApi,
      estudiantes: api.estudiantesApi,
      registros: api.registrosApi,
      alertas: api.alertasApi,
      bitacora: api.bitacoraApi,
      intervenciones: api.intervencionesApi,
      sesion: local.sesionLocal,
      motor,
    }
  : {
      tutores: local.tutoresLocal,
      estudiantes: local.estudiantesLocal,
      registros: local.registrosLocal,
      alertas: local.alertasLocal,
      bitacora: local.bitacoraLocal,
      intervenciones: local.intervencionesLocal,
      sesion: local.sesionLocal,
      motor,
    }

export const casosUso = crearCasosUso(dependencias)
export const modoDatos = usarApi ? 'api' : 'local'
