import type { ReactNode } from 'react'
import { Boton } from './Boton'
import { cn } from './estilos'
import { Icono } from './Icono'

export function Cargando({ texto = 'Cargando…', className }: { texto?: string; className?: string }) {
  return (
    <div role="status" aria-live="polite" className={cn('flex flex-col items-center justify-center gap-3 py-12 text-tinta-500', className)}>
      <Icono nombre="progress_activity" className="animate-spin text-3xl text-marca-600" />
      <p className="text-sm font-medium">{texto}</p>
    </div>
  )
}

/** Bloques grises que imitan el contenido mientras carga. */
export function Esqueleto({ lineas = 3, className }: { lineas?: number; className?: string }) {
  return (
    <div aria-hidden className={cn('flex animate-pulse flex-col gap-3', className)}>
      {Array.from({ length: lineas }, (_, i) => (
        <div key={i} className="h-4 rounded-lg bg-tinta-100" style={{ width: `${100 - ((i * 17) % 45)}%` }} />
      ))}
    </div>
  )
}

interface PropsEstado {
  icono?: string
  titulo: string
  descripcion?: ReactNode
  accion?: ReactNode
  className?: string
}

export function EstadoVacio({ icono = 'inbox', titulo, descripcion, accion, className }: PropsEstado) {
  return (
    <div className={cn('animate__animated animate__fadeIn flex flex-col items-center gap-3 px-6 py-12 text-center', className)}>
      <span className="grid size-14 place-items-center rounded-2xl bg-tinta-100 text-tinta-500">
        <Icono nombre={icono} className="text-3xl" />
      </span>
      <div>
        <p className="font-semibold text-tinta-900">{titulo}</p>
        {descripcion && <p className="mt-1 max-w-sm text-sm text-tinta-500">{descripcion}</p>}
      </div>
      {accion}
    </div>
  )
}

export function EstadoError({
  titulo = 'Algo salió mal',
  descripcion = 'No pudimos cargar la información. Intenta de nuevo.',
  alReintentar,
  className,
}: Partial<PropsEstado> & { alReintentar?: () => void }) {
  return (
    <div role="alert" className={cn('animate__animated animate__fadeIn flex flex-col items-center gap-3 px-6 py-12 text-center', className)}>
      <span className="grid size-14 place-items-center rounded-2xl bg-peligro-50 text-peligro-600">
        <Icono nombre="cloud_off" className="text-3xl" />
      </span>
      <div>
        <p className="font-semibold text-tinta-900">{titulo}</p>
        <p className="mt-1 max-w-sm text-sm text-tinta-500">{descripcion}</p>
      </div>
      {alReintentar && (
        <Boton variante="secundario" icono="refresh" onClick={alReintentar}>
          Reintentar
        </Boton>
      )}
    </div>
  )
}

type TipoAviso = 'info' | 'exito' | 'advertencia' | 'error'

const AVISO: Record<TipoAviso, { icono: string; clases: string }> = {
  info: { icono: 'info', clases: 'bg-marca-50 border-marca-100 text-marca-700' },
  exito: { icono: 'check_circle', clases: 'bg-exito-50 border-exito-100 text-exito-700' },
  advertencia: { icono: 'warning', clases: 'bg-aviso-50 border-aviso-100 text-aviso-700' },
  error: { icono: 'error', clases: 'bg-peligro-50 border-peligro-100 text-peligro-700' },
}

export function Aviso({
  tipo = 'info',
  titulo,
  children,
  alCerrar,
  className,
}: {
  tipo?: TipoAviso
  titulo?: string
  children?: ReactNode
  alCerrar?: () => void
  className?: string
}) {
  const a = AVISO[tipo]
  return (
    <div
      role={tipo === 'error' ? 'alert' : 'status'}
      className={cn('animate__animated animate__fadeInDown flex items-start gap-3 rounded-xl border px-4 py-3 text-sm', a.clases, className)}
    >
      <Icono nombre={a.icono} relleno className="mt-px text-lg" />
      <div className="min-w-0 flex-1">
        {titulo && <p className="font-semibold">{titulo}</p>}
        {children && <div className={cn(titulo && 'mt-0.5', 'opacity-90')}>{children}</div>}
      </div>
      {alCerrar && (
        <button type="button" onClick={alCerrar} aria-label="Cerrar aviso" className="-m-1 rounded-lg p-1 opacity-70 hover:opacity-100">
          <Icono nombre="close" />
        </button>
      )}
    </div>
  )
}
