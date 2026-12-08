import type { HTMLAttributes, ReactNode } from 'react'
import { cn } from './estilos'

interface Props extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  titulo?: ReactNode
  descripcion?: ReactNode
  acciones?: ReactNode
  /** Sin relleno interno (para listas que llegan al borde). */
  sinRelleno?: boolean
}

export function Tarjeta({ titulo, descripcion, acciones, sinRelleno, className, children, ...resto }: Props) {
  return (
    <section className={cn('rounded-2xl border border-tinta-200 bg-white shadow-tarjeta', className)} {...resto}>
      {(titulo || acciones) && (
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-tinta-100 px-5 py-4">
          <div className="min-w-0">
            {titulo && <h3 className="text-base">{titulo}</h3>}
            {descripcion && <p className="mt-0.5 text-sm text-tinta-500">{descripcion}</p>}
          </div>
          {acciones && <div className="flex items-center gap-2">{acciones}</div>}
        </header>
      )}
      <div className={cn(!sinRelleno && 'p-5')}>{children}</div>
    </section>
  )
}
