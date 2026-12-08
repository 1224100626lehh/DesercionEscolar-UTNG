import { Component, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Boton, EstadoError, EstadoVacio } from '../ui'
import { RUTAS } from './rutas'

export function Pagina404() {
  const navigate = useNavigate()
  return (
    <EstadoVacio
      icono="search_off"
      titulo="No encontramos esta página"
      descripcion="La ruta que buscas no existe o se movió. Vuelve al panel para continuar."
      accion={<Boton icono="dashboard" onClick={() => navigate(RUTAS.panel)}>Ir al panel</Boton>}
    />
  )
}

export function NoAutorizado() {
  const navigate = useNavigate()
  return (
    <EstadoVacio
      icono="lock"
      titulo="Acceso no autorizado"
      descripcion="No tienes permiso para ver esta información. Si crees que es un error, habla con coordinación."
      accion={<Boton variante="secundario" icono="arrow_back" onClick={() => navigate(RUTAS.panel)}>Volver al panel</Boton>}
    />
  )
}

/** Frontera de error: cualquier fallo inesperado ofrece una salida clara (06/QA). */
export class ErrorBoundary extends Component<{ children: ReactNode }, { fallo: boolean }> {
  state = { fallo: false }

  static getDerivedStateFromError() {
    return { fallo: true }
  }

  componentDidCatch(error: unknown) {
    // Sin datos de estudiantes en consola (04).
    console.error('Error inesperado en la interfaz:', error instanceof Error ? error.name : 'desconocido')
  }

  render() {
    if (!this.state.fallo) return this.props.children
    return (
      <ErrorInesperado
        alReintentar={() => this.setState({ fallo: false })}
      />
    )
  }
}

function ErrorInesperado({ alReintentar }: { alReintentar: () => void }) {
  const navigate = useNavigate()
  const ubicacion = useLocation()
  void ubicacion
  return (
    <div className="flex flex-col items-center gap-3">
      <EstadoError
        titulo="Algo salió mal"
        descripcion="Ocurrió un error inesperado. Tus datos guardados no se pierden."
        alReintentar={alReintentar}
      />
      <Boton variante="fantasma" icono="dashboard" onClick={() => navigate(RUTAS.panel)}>
        Ir al panel
      </Boton>
    </div>
  )
}
