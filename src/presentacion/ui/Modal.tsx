import { useEffect, useId, useRef, type CSSProperties, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { cn } from './estilos'
import { Icono } from './Icono'

interface Props {
  abierto: boolean
  alCerrar: () => void
  titulo: string
  descripcion?: string
  children?: ReactNode
  pie?: ReactNode
  tamano?: 'sm' | 'md' | 'lg'
}

const ANCHO = { sm: 'max-w-sm', md: 'max-w-lg', lg: 'max-w-2xl' }

export function Modal({ abierto, alCerrar, titulo, descripcion, children, pie, tamano = 'md' }: Props) {
  const idTitulo = useId()
  const panel = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!abierto) return
    const previo = document.activeElement as HTMLElement | null
    const enfocable = panel.current?.querySelector<HTMLElement>('input, select, textarea, button:not([data-cerrar])')
    ;(enfocable ?? panel.current)?.focus()
    const alTeclear = (e: KeyboardEvent) => e.key === 'Escape' && alCerrar()
    document.addEventListener('keydown', alTeclear)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', alTeclear)
      document.body.style.overflow = ''
      previo?.focus()
    }
  }, [abierto, alCerrar])

  if (!abierto) return null

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-4">
      <div className="animate__animated animate__fadeIn absolute inset-0 bg-tinta-900/40 backdrop-blur-[2px]" onClick={alCerrar} aria-hidden />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={idTitulo}
        tabIndex={-1}
        className={cn(
          'animate__animated animate__fadeInUp relative flex max-h-[90vh] w-full flex-col rounded-t-2xl bg-white shadow-modal focus:outline-none sm:rounded-2xl',
          ANCHO[tamano],
        )}
        style={{ '--animate-duration': '300ms' } as CSSProperties}
      >
        <header className="flex items-start justify-between gap-4 px-6 pt-5 pb-3">
          <div>
            <h2 id={idTitulo} className="text-lg">
              {titulo}
            </h2>
            {descripcion && <p className="mt-1 text-sm text-tinta-500">{descripcion}</p>}
          </div>
          <button
            type="button"
            data-cerrar
            onClick={alCerrar}
            aria-label="Cerrar"
            className="-m-1 grid size-8 place-items-center rounded-lg text-tinta-500 hover:bg-tinta-100 hover:text-tinta-900"
          >
            <Icono nombre="close" />
          </button>
        </header>
        <div className="overflow-y-auto px-6 py-2">{children}</div>
        {pie && <footer className="flex flex-col-reverse gap-2 px-6 pt-3 pb-5 sm:flex-row sm:justify-end">{pie}</footer>}
      </div>
    </div>,
    document.body,
  )
}
