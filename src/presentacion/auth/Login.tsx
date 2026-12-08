import { useEffect, useState, type FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { REGLAS_INICIO_SESION } from '../../dominio/reglas-campos'
import { Aviso, Boton, CampoTexto, Icono, Tarjeta } from '../ui'
import { camposDeError, mensajeDeError } from '../compartido/ayudas'
import { useSesion } from './ganchos-sesion'
import { RUTAS } from '../paginas/rutas'

/** Cuentas de demostración (correo y rol). La contraseña nunca se muestra en pantalla (04). */
const CUENTAS_DEMO = [
  { correo: 'laura.ramirez@utng.edu.mx', rol: 'Tutora' },
  { correo: 'carlos.mendoza@utng.edu.mx', rol: 'Tutor' },
  { correo: 'coordinacion@utng.edu.mx', rol: 'Coordinación' },
] as const

const MAX_INTENTOS = 3
const BLOQUEO_SEGUNDOS = 30

export function Login() {
  const { sesion, caducada, entrar } = useSesion()
  const navigate = useNavigate()
  const ubicacion = useLocation()
  const [correo, setCorreo] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [intentos, setIntentos] = useState(0)
  const [bloqueo, setBloqueo] = useState(0)

  const destinoCrudo = (ubicacion.state as { desde?: string } | null)?.desde
  const desde =
    destinoCrudo?.startsWith('/') && !destinoCrudo.startsWith('//') ? destinoCrudo : RUTAS.panel

  useEffect(() => {
    if (bloqueo <= 0) return
    const t = setTimeout(() => setBloqueo((s) => Math.max(0, s - 1)), 1000)
    return () => clearTimeout(t)
  }, [bloqueo])

  if (sesion) return <Navigate to={desde || RUTAS.panel} replace />

  async function alEnviar(e: FormEvent) {
    e.preventDefault()
    setErrores({})
    setErrorGeneral(null)
    setGuardando(true)
    try {
      await entrar({ correo, contrasena })
      navigate(desde || RUTAS.panel, { replace: true })
    } catch (err) {
      const campos = camposDeError(err)
      if (Object.keys(campos).length > 0) {
        setErrores(campos)
      } else {
        // Mensaje genérico de credenciales (04): nunca revela qué falló.
        setErrorGeneral(mensajeDeError(err))
        const nuevos = intentos + 1
        setIntentos(nuevos)
        if (nuevos >= MAX_INTENTOS) {
          setBloqueo(BLOQUEO_SEGUNDOS)
          setIntentos(0)
          setErrorGeneral('Demasiados intentos. Espera 30 segundos e inténtalo de nuevo.')
        }
      }
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="animate__animated animate__fadeInUp flex w-full max-w-md flex-col gap-4">
      <div className="flex flex-col items-center gap-2 text-center">
        <span className="grid size-12 place-items-center rounded-2xl bg-marca-600 text-white shadow-tarjeta">
          <Icono nombre="radar" className="text-2xl" />
        </span>
        <h1 className="text-2xl">Alerta Temprana · UTNG</h1>
        <p className="text-sm text-tinta-500">
          Seguimiento semanal en porcentajes para acompañar a tus estudiantes.
        </p>
      </div>

      <Tarjeta>
        {caducada && (
          <Aviso tipo="advertencia" titulo="Tu sesión caducó" className="mb-4">
            Por seguridad volviste al inicio de sesión. Entra de nuevo para continuar.
          </Aviso>
        )}
        {errorGeneral && (
          <Aviso tipo="error" className="mb-4">
            {errorGeneral}
          </Aviso>
        )}
        <form onSubmit={alEnviar} noValidate className="flex flex-col gap-4">
          <CampoTexto
            regla={REGLAS_INICIO_SESION.correo}
            type="email"
            autoComplete="username"
            icono="mail"
            value={correo}
            error={errores.correo}
            disabled={bloqueo > 0}
            onChange={(e) => setCorreo(e.target.value)}
          />
          <CampoTexto
            regla={REGLAS_INICIO_SESION.contrasena}
            type="password"
            autoComplete="current-password"
            icono="lock"
            value={contrasena}
            error={errores.contrasena}
            ayuda={bloqueo > 0 ? `Bloqueo temporal: ${bloqueo} s` : undefined}
            disabled={bloqueo > 0}
            onChange={(e) => setContrasena(e.target.value)}
          />
          <Boton type="submit" anchoCompleto icono="login" cargando={guardando} disabled={bloqueo > 0}>
            {bloqueo > 0 ? `Espera ${bloqueo} s` : 'Iniciar sesión'}
          </Boton>
        </form>
      </Tarjeta>

      <Tarjeta titulo="Cuentas de prueba" descripcion="Toca una para escribir su correo. La contraseña está en el README.">
        <ul className="flex flex-col gap-2">
          {CUENTAS_DEMO.map((c) => (
            <li key={c.correo}>
              <button
                type="button"
                onClick={() => setCorreo(c.correo)}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left transition-colors hover:bg-tinta-50 focus-visible:outline-2 focus-visible:outline-marca-500"
              >
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-marca-50 text-marca-700">
                  <Icono nombre={c.rol === 'Coordinación' ? 'admin_panel_settings' : 'person'} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold text-tinta-900">{c.correo}</span>
                  <span className="block text-xs text-tinta-500">{c.rol}</span>
                </span>
                <Icono nombre="edit" className="text-tinta-400" />
              </button>
            </li>
          ))}
        </ul>
      </Tarjeta>
    </div>
  )
}
