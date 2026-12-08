import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { Navigate, useLocation, useParams } from 'react-router-dom'
import { casosUso } from '../../infraestructura/contenedor'
import type { Rol, Sesion } from '../../dominio/entidades'
import { ErrorNoEncontrado } from '../../dominio/errores'
import { Cargando } from '../ui'
import { RUTAS } from '../paginas/rutas'
import { CtxSesion, type ContextoSesion } from './contexto-sesion'

/**
 * Autenticación (agente 04): proveedor de sesión y rutas protegidas.
 * Los hooks `useSesion` / `usePermisos` viven en `ganchos-sesion.ts`.
 */

function marcarCaducada() {
  try {
    sessionStorage.setItem('utng-sesion-caducada', '1')
  } catch {
    /* sin sessionStorage el aviso simplemente no se muestra */
  }
}

export function ProveedorSesion({ children }: { children: ReactNode }) {
  // La sesión se lee una sola vez al montar (localStorage vía caso de uso).
  const [inicial] = useState(() => {
    const guardada = casosUso.obtenerSesion()
    if (guardada) casosUso.limpiarAvisoCaducada()
    return {
      sesion: guardada,
      caducada: !guardada && casosUso.sesionCaducada(),
    }
  })
  const [sesion, setSesion] = useState<Sesion | null>(inicial.sesion)
  const [caducada, setCaducada] = useState(inicial.caducada)

  // Caducidad en vivo: al vencer el plazo se cierra y el login avisa.
  useEffect(() => {
    if (!sesion?.expira) return
    const restante = new Date(sesion.expira).getTime() - Date.now()
    const alExpirar = () => {
      void casosUso.cerrarSesion().then(() => {
        marcarCaducada()
        setSesion(null)
        setCaducada(true)
      })
    }
    if (restante <= 0) {
      alExpirar()
      return
    }
    const temporizador = setTimeout(alExpirar, restante)
    return () => clearTimeout(temporizador)
  }, [sesion])

  const entrar = useCallback(async (datos: { correo: string; contrasena: string }) => {
    const nueva = await casosUso.iniciarSesion(datos)
    setCaducada(false)
    casosUso.limpiarAvisoCaducada()
    setSesion(nueva)
  }, [])

  const salir = useCallback(async () => {
    try {
      await casosUso.cerrarSesion()
    } finally {
      setSesion(null)
    }
  }, [])

  const valor = useMemo<ContextoSesion>(
    () => ({ sesion, cargando: false, caducada, entrar, salir }),
    [sesion, caducada, entrar, salir],
  )

  return <CtxSesion.Provider value={valor}>{children}</CtxSesion.Provider>
}

/** Sin sesión → /login recordando la ruta pedida. */
export function RutaProtegida({ children }: { children: ReactNode }) {
  const [sesion] = useState<Sesion | null>(() => casosUso.obtenerSesion())
  const ubicacion = useLocation()
  if (!sesion)
    return <Navigate to={RUTAS.login} replace state={{ desde: ubicacion.pathname + ubicacion.search }} />
  return <>{children}</>
}

/** Exige uno de los roles; si no, "Acceso no autorizado". */
export function RutaPorRol({ roles, children }: { roles: Rol[]; children: ReactNode }) {
  const ubicacion = useLocation()
  const [sesion] = useState<Sesion | null>(() => casosUso.obtenerSesion())
  if (!sesion)
    return <Navigate to={RUTAS.login} replace state={{ desde: ubicacion.pathname + ubicacion.search }} />
  if (!roles.includes(sesion.tutor.rol)) return <Navigate to={RUTAS.noAutorizado} replace />
  return <>{children}</>
}

/**
 * Comprueba que el estudiante de `:id` pertenece al tutor de la sesión
 * (el coordinador puede abrir cualquiera: solo ve datos de registro).
 * Ajena → /no-autorizado; inexistente → 404.
 */
export function RutaPropia({ children }: { children: ReactNode }) {
  const { id } = useParams()
  const ubicacion = useLocation()
  const [sesion] = useState<Sesion | null>(() => casosUso.obtenerSesion())
  const [estado, setEstado] = useState<'cargando' | 'ok' | 'denegado' | 'no-encontrado'>('cargando')

  useEffect(() => {
    if (!sesion || !id) return
    let vigente = true
    casosUso
      .consultarHistorial(sesion, id)
      .then(() => vigente && setEstado('ok'))
      .catch((err: unknown) => {
        if (!vigente) return
        setEstado(err instanceof ErrorNoEncontrado ? 'no-encontrado' : 'denegado')
      })
    return () => {
      vigente = false
    }
  }, [sesion, id])

  if (!sesion)
    return <Navigate to={RUTAS.login} replace state={{ desde: ubicacion.pathname + ubicacion.search }} />
  if (estado === 'cargando') return <Cargando texto="Verificando el acceso a este estudiante…" />
  if (estado === 'no-encontrado') return <Navigate to={RUTAS.noEncontrado} replace />
  if (estado === 'denegado') return <Navigate to={RUTAS.noAutorizado} replace />
  return <>{children}</>
}
