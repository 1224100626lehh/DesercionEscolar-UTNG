import { useCallback, useContext } from 'react'
import type { Rol } from '../../dominio/entidades'
import { CtxSesion, type Accion } from './contexto-sesion'

export function useSesion() {
  const ctx = useContext(CtxSesion)
  if (!ctx) throw new Error('useSesion debe usarse dentro de ProveedorSesion.')
  return ctx
}

/**
 * Única fuente de decisión de roles (04). `recursoTutorId` permite comprobar
 * propiedad: un tutor solo actúa sobre estudiantes con su propio tutorId.
 */
export function usePermisos() {
  const { sesion } = useSesion()
  const rol: Rol | null = sesion?.tutor.rol ?? null

  const puede = useCallback(
    (accion: Accion, recursoTutorId?: string): boolean => {
      if (!sesion) return false
      const esTutor = sesion.tutor.rol === 'tutor'
      const propio = recursoTutorId === undefined || recursoTutorId === sesion.tutor.id
      switch (accion) {
        case 'estudiantes.ver':
          return esTutor ? propio : true
        case 'estudiantes.agregar':
          return true
        case 'estudiantes.editar':
        case 'estudiantes.desactivar':
          return esTutor ? propio : true
        case 'estudiantes.verRiesgo':
          return esTutor && recursoTutorId !== undefined && propio
        case 'simulador.usar':
        case 'alertas.ver':
        case 'intervenciones.gestionar':
          return esTutor && propio
        case 'tutores.gestionar':
        case 'bitacora.ver':
          return !esTutor
        default:
          return false
      }
    },
    [sesion],
  )

  return {
    puede,
    rol,
    esTutor: rol === 'tutor',
    esCoordinador: rol === 'coordinador',
    tutorId: sesion?.tutor.id,
  }
}
