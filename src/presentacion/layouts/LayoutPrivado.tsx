import { useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Boton, Icono, cn } from '../ui'
import { usePermisos, useSesion } from '../auth/ganchos-sesion'
import type { Accion } from '../auth/contexto-sesion'
import { RUTAS } from '../paginas/rutas'

interface ItemMenu {
  ruta: string
  texto: string
  icono: string
  accion?: Accion
  exacto?: boolean
}

const ITEMS: ItemMenu[] = [
  { ruta: RUTAS.panel, texto: 'Panel', icono: 'dashboard', exacto: true },
  { ruta: RUTAS.estudiantes, texto: 'Estudiantes', icono: 'groups', accion: 'estudiantes.ver' },
  { ruta: RUTAS.alertas, texto: 'Alertas', icono: 'notifications_active', accion: 'alertas.ver' },
  { ruta: RUTAS.intervenciones, texto: 'Intervenciones', icono: 'edit_note', accion: 'intervenciones.gestionar' },
  { ruta: RUTAS.tutores, texto: 'Tutores', icono: 'supervisor_account', accion: 'tutores.gestionar' },
  { ruta: RUTAS.bitacora, texto: 'Bitácora', icono: 'history', accion: 'bitacora.ver' },
  { ruta: RUTAS.perfil, texto: 'Mi cuenta', icono: 'person' },
]

function claseItem(activo: boolean): string {
  return cn(
    'flex h-10 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors',
    activo ? 'bg-marca-600 text-white shadow-sm' : 'text-tinta-600 hover:bg-tinta-100 hover:text-tinta-900',
  )
}

/** Layout privado (06): menú lateral por rol + encabezado; cajón en móvil. */
export function LayoutPrivado() {
  const { sesion, salir } = useSesion()
  const { puede, esCoordinador } = usePermisos()
  const [menuAbierto, setMenuAbierto] = useState(false)
  const navigate = useNavigate()
  const ubicacion = useLocation()

  // Título de pestaña genérico por sección: nunca lleva datos de estudiantes.
  useEffect(() => {
    const seccion = ITEMS.find((i) => ubicacion.pathname === i.ruta || ubicacion.pathname.startsWith(`${i.ruta}/`))
    document.title = seccion && seccion.ruta !== RUTAS.panel ? `${seccion.texto} · Alerta Temprana` : 'Panel · Alerta Temprana'
  }, [ubicacion.pathname])

  if (!sesion) return null
  const visibles = ITEMS.filter((i) => !i.accion || puede(i.accion))
  const rolTexto = sesion.tutor.rol === 'coordinador' ? 'Coordinación' : 'Tutor'
  const iniciales = sesion.tutor.nombre
    .replace(/^(Mtra\.|Mtro\.|Dra\.|Dr\.)\s*/, '')
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')

  async function cerrarSesion() {
    await salir()
    navigate(RUTAS.login, { replace: true })
  }

  const menu = (
    <nav aria-label="Menú principal" className="flex flex-col gap-1">
      {visibles.map((item) => (
        <NavLink
          key={item.ruta}
          to={item.ruta}
          end={item.exacto}
          onClick={() => setMenuAbierto(false)}
          className={({ isActive }) => claseItem(isActive)}
        >
          <Icono nombre={item.icono} />
          {item.texto}
        </NavLink>
      ))}
      {puede('estudiantes.agregar') && (
        <Link
          to={RUTAS.nuevoEstudiante}
          onClick={() => setMenuAbierto(false)}
          className={cn(claseItem(false), 'mt-3 border border-dashed border-marca-200 text-marca-700 hover:bg-marca-50')}
        >
          <Icono nombre="person_add" />
          Agregar estudiante
        </Link>
      )}
    </nav>
  )

  const tarjetaUsuario = (
    <div className="flex items-center gap-3 rounded-2xl border border-tinta-200 bg-tinta-50 p-3">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-marca-600 text-sm font-bold text-white" aria-hidden>
        {iniciales}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold text-tinta-900">{sesion.tutor.nombre}</p>
        <p className="text-xs text-tinta-500">{rolTexto}</p>
      </div>
      <button
        type="button"
        onClick={cerrarSesion}
        aria-label="Cerrar sesión"
        title="Cerrar sesión"
        className="grid size-9 shrink-0 place-items-center rounded-lg text-tinta-500 transition-colors hover:bg-white hover:text-peligro-600"
      >
        <Icono nombre="logout" />
      </button>
    </div>
  )

  return (
    <div className="min-h-svh lg:grid lg:grid-cols-[260px_1fr]">
      {/* Lateral en escritorio */}
      <aside className="sticky top-0 hidden h-svh flex-col gap-5 border-r border-tinta-200 bg-white p-4 lg:flex">
        <Link to={RUTAS.panel} className="flex items-center gap-2 px-1 pt-1">
          <span className="grid size-9 place-items-center rounded-xl bg-marca-600 text-white">
            <Icono nombre="radar" />
          </span>
          <span>
            <span className="block text-sm font-extrabold text-tinta-900">Alerta Temprana</span>
            <span className="block text-xs text-tinta-500">UTNG · {esCoordinador ? 'Coordinación' : 'Tutor'}</span>
          </span>
        </Link>
        {menu}
        <div className="mt-auto">{tarjetaUsuario}</div>
      </aside>

      {/* Encabezado móvil */}
      <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-tinta-200 bg-white/90 px-4 backdrop-blur lg:hidden">
        <button
          type="button"
          onClick={() => setMenuAbierto(true)}
          aria-label="Abrir menú"
          className="grid size-10 place-items-center rounded-xl border border-tinta-200 text-tinta-700"
        >
          <Icono nombre="menu" />
        </button>
        <p className="text-sm font-extrabold text-tinta-900">Alerta Temprana</p>
        <span className="ml-auto grid size-9 place-items-center rounded-full bg-marca-600 text-xs font-bold text-white" aria-hidden>
          {iniciales}
        </span>
      </header>

      {/* Cajón móvil */}
      {menuAbierto && (
        <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menú">
          <button type="button" aria-label="Cerrar menú" className="animate__animated animate__fadeIn absolute inset-0 bg-tinta-900/40" onClick={() => setMenuAbierto(false)} />
          <div className="animate__animated animate__fadeInLeft absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col gap-5 bg-white p-4 shadow-modal">
            <div className="flex items-center justify-between">
              <p className="text-sm font-extrabold text-tinta-900">Menú</p>
              <button type="button" onClick={() => setMenuAbierto(false)} aria-label="Cerrar menú" className="grid size-9 place-items-center rounded-lg text-tinta-600 hover:bg-tinta-100">
                <Icono nombre="close" />
              </button>
            </div>
            {menu}
            <div className="mt-auto">
              {tarjetaUsuario}
              <Boton variante="fantasma" icono="logout" className="mt-2 w-full" onClick={cerrarSesion}>
                Cerrar sesión
              </Boton>
            </div>
          </div>
        </div>
      )}

      <main className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:py-8">
        <Outlet />
      </main>
    </div>
  )
}
