import { createContext } from 'react'
import type { Sesion } from '../../dominio/entidades'

export type Accion =
  | 'estudiantes.ver'
  | 'estudiantes.agregar'
  | 'estudiantes.editar'
  | 'estudiantes.desactivar'
  | 'estudiantes.verRiesgo'
  | 'simulador.usar'
  | 'alertas.ver'
  | 'intervenciones.gestionar'
  | 'tutores.gestionar'
  | 'bitacora.ver'

export interface ContextoSesion {
  sesion: Sesion | null
  cargando: boolean
  caducada: boolean
  entrar: (datos: { correo: string; contrasena: string }) => Promise<void>
  salir: () => Promise<void>
}

export const CtxSesion = createContext<ContextoSesion | null>(null)
