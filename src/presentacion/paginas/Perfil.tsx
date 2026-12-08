import { useNavigate } from 'react-router-dom'
import { Boton, Tarjeta } from '../ui'
import { useSesion } from '../auth/ganchos-sesion'
import { formatearFecha } from '../compartido/ayudas'
import { RUTAS } from './rutas'

export function Perfil() {
  const { sesion, salir } = useSesion()
  const navigate = useNavigate()
  if (!sesion) return null

  async function cerrarSesion() {
    await salir()
    navigate(RUTAS.login, { replace: true })
  }

  const filas: [string, string][] = [
    ['Nombre', sesion.tutor.nombre],
    ['Correo institucional', sesion.tutor.correo],
    ['Rol', sesion.tutor.rol === 'coordinador' ? 'Coordinación' : 'Tutor'],
    ['Sesión iniciada', formatearFecha(sesion.iniciada)],
    ...(sesion.expira ? ([['La sesión caduca', formatearFecha(sesion.expira)]] as [string, string][]) : []),
  ]

  return (
    <div className="animate__animated animate__fadeIn mx-auto flex max-w-xl flex-col gap-4">
      <h1 className="text-2xl sm:text-3xl">Mi cuenta</h1>
      <Tarjeta titulo="Datos de la sesión" descripcion="Los datos de estudiantes solo los consulta el tutor autorizado de cada uno.">
        <dl className="flex flex-col divide-y divide-tinta-100">
          {filas.map(([etiqueta, valor]) => (
            <div key={etiqueta} className="flex flex-wrap items-baseline justify-between gap-2 py-3">
              <dt className="text-sm text-tinta-500">{etiqueta}</dt>
              <dd className="text-sm font-semibold text-tinta-900">{valor}</dd>
            </div>
          ))}
        </dl>
        <Boton variante="peligro" icono="logout" onClick={cerrarSesion} className="mt-3">
          Cerrar sesión
        </Boton>
      </Tarjeta>
      <p className="text-xs text-tinta-500">
        Esta es una demostración local: la sesión y los datos viven en este navegador (localStorage), sin servidor.
      </p>
    </div>
  )
}
