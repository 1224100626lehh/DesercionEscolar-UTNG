import { Suspense, lazy } from 'react'
import { BrowserRouter, Route, Routes, useLocation } from 'react-router-dom'
import { ProveedorSesion, RutaPorRol, RutaPropia, RutaProtegida } from './presentacion/auth/SesionContexto'
import { Login } from './presentacion/auth/Login'
import { Cargando } from './presentacion/ui'
import { LayoutPrivado } from './presentacion/layouts/LayoutPrivado'
import { LayoutPublico } from './presentacion/layouts/LayoutPublico'
import { Dashboard } from './presentacion/paginas/Dashboard'
import { Perfil } from './presentacion/paginas/Perfil'
import { ErrorBoundary, NoAutorizado, Pagina404 } from './presentacion/paginas/Errores'
import { Catalogo } from './presentacion/ui/Catalogo'
import { PATRONES, RUTAS } from './presentacion/paginas/rutas'

/** Carga diferida de los módulos de seguimiento (06). */
const ListaEstudiantes = lazy(() => import('./presentacion/seguimiento/Estudiantes').then((m) => ({ default: m.ListaEstudiantes })))
const EstudianteDetalle = lazy(() => import('./presentacion/seguimiento/EstudianteDetalle').then((m) => ({ default: m.EstudianteDetalle })))
const EstudianteFormulario = lazy(() => import('./presentacion/seguimiento/EstudianteFormulario').then((m) => ({ default: m.EstudianteFormulario })))
const Simulador = lazy(() => import('./presentacion/seguimiento/Simulador').then((m) => ({ default: m.Simulador })))
const ListaAlertas = lazy(() => import('./presentacion/seguimiento/Alertas').then((m) => ({ default: m.ListaAlertas })))
const DetalleAlerta = lazy(() => import('./presentacion/seguimiento/Alertas').then((m) => ({ default: m.DetalleAlerta })))
const ListaIntervenciones = lazy(() => import('./presentacion/seguimiento/Intervenciones').then((m) => ({ default: m.ListaIntervenciones })))
const IntervencionFormulario = lazy(() => import('./presentacion/seguimiento/Intervenciones').then((m) => ({ default: m.IntervencionFormulario })))
const Tutores = lazy(() => import('./presentacion/seguimiento/Tutores').then((m) => ({ default: m.Tutores })))
const Bitacora = lazy(() => import('./presentacion/seguimiento/Bitacora').then((m) => ({ default: m.Bitacora })))

function ConFallback({ children }: { children: React.ReactNode }) {
  return <Suspense fallback={<Cargando texto="Cargando módulo…" />}>{children}</Suspense>
}

function Rutas() {
  const ubicacion = useLocation()
  return (
    <ErrorBoundary key={ubicacion.pathname}>
      <Routes>
        {/* Público */}
        <Route element={<LayoutPublico />}>
          <Route path={RUTAS.login} element={<Login />} />
        </Route>
        <Route path={RUTAS.catalogo} element={<Catalogo />} />
        <Route path={RUTAS.noAutorizado} element={<NoAutorizado />} />
        <Route path={RUTAS.noEncontrado} element={<Pagina404 />} />

        {/* Privado */}
        <Route
          element={
            <RutaProtegida>
              <LayoutPrivado />
            </RutaProtegida>
          }
        >
          <Route path={RUTAS.panel} element={<Dashboard />} />
          <Route path={RUTAS.perfil} element={<Perfil />} />

          <Route path={RUTAS.estudiantes} element={<ConFallback><ListaEstudiantes /></ConFallback>} />
          {/* /estudiantes/nuevo va ANTES que /estudiantes/:id (06) */}
          <Route path={RUTAS.nuevoEstudiante} element={<ConFallback><EstudianteFormulario modo="crear" /></ConFallback>} />
          <Route
            path={PATRONES.estudiante}
            element={
              <RutaPropia>
                <ConFallback><EstudianteDetalle /></ConFallback>
              </RutaPropia>
            }
          />
          <Route
            path={PATRONES.editarEstudiante}
            element={
              <RutaPropia>
                <ConFallback><EstudianteFormulario modo="editar" /></ConFallback>
              </RutaPropia>
            }
          />
          <Route
            path={PATRONES.simuladorEstudiante}
            element={
              <RutaPorRol roles={['tutor']}>
                <RutaPropia>
                  <ConFallback><Simulador /></ConFallback>
                </RutaPropia>
              </RutaPorRol>
            }
          />

          <Route
            path={RUTAS.alertas}
            element={
              <RutaPorRol roles={['tutor']}>
                <ConFallback><ListaAlertas /></ConFallback>
              </RutaPorRol>
            }
          />
          <Route
            path={PATRONES.alerta}
            element={
              <RutaPorRol roles={['tutor']}>
                <ConFallback><DetalleAlerta /></ConFallback>
              </RutaPorRol>
            }
          />

          <Route
            path={RUTAS.intervenciones}
            element={
              <RutaPorRol roles={['tutor']}>
                <ConFallback><ListaIntervenciones /></ConFallback>
              </RutaPorRol>
            }
          />
          <Route
            path={RUTAS.nuevaIntervencion}
            element={
              <RutaPorRol roles={['tutor']}>
                <ConFallback><IntervencionFormulario modo="crear" /></ConFallback>
              </RutaPorRol>
            }
          />
          <Route
            path={PATRONES.editarIntervencion}
            element={
              <RutaPorRol roles={['tutor']}>
                <ConFallback><IntervencionFormulario modo="editar" /></ConFallback>
              </RutaPorRol>
            }
          />

          <Route
            path={RUTAS.tutores}
            element={
              <RutaPorRol roles={['coordinador']}>
                <ConFallback><Tutores /></ConFallback>
              </RutaPorRol>
            }
          />
          <Route
            path={RUTAS.bitacora}
            element={
              <RutaPorRol roles={['coordinador']}>
                <ConFallback><Bitacora /></ConFallback>
              </RutaPorRol>
            }
          />
        </Route>

        <Route path="*" element={<Pagina404 />} />
      </Routes>
    </ErrorBoundary>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <ProveedorSesion>
        <Rutas />
      </ProveedorSesion>
    </BrowserRouter>
  )
}
