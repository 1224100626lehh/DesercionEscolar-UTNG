import type { ButtonHTMLAttributes } from 'react'
import { CONTROL, cn } from './estilos'
import { Icono } from './Icono'

type Variante = 'primario' | 'secundario' | 'fantasma' | 'peligro'

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variante?: Variante
  tamano?: 'sm' | 'md'
  icono?: string
  iconoDerecha?: string
  cargando?: boolean
  anchoCompleto?: boolean
}

const VARIANTES: Record<Variante, string> = {
  primario: 'bg-marca-600 text-white hover:bg-marca-700 active:bg-marca-700 shadow-sm',
  secundario: 'bg-white text-tinta-700 border border-tinta-200 hover:bg-tinta-50 hover:border-tinta-300',
  fantasma: 'text-tinta-600 hover:bg-tinta-100 hover:text-tinta-900',
  peligro: 'bg-peligro-600 text-white hover:bg-peligro-700 shadow-sm',
}

export function Boton({
  variante = 'primario',
  tamano = 'md',
  icono,
  iconoDerecha,
  cargando = false,
  anchoCompleto = false,
  disabled,
  className,
  children,
  type = 'button',
  ...resto
}: Props) {
  return (
    <button
      type={type}
      disabled={disabled || cargando}
      aria-busy={cargando || undefined}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-xl font-semibold whitespace-nowrap',
        'transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50',
        CONTROL[tamano],
        VARIANTES[variante],
        anchoCompleto && 'w-full',
        className,
      )}
      {...resto}
    >
      {cargando ? (
        <Icono nombre="progress_activity" className="animate-spin" />
      ) : (
        icono && <Icono nombre={icono} />
      )}
      {children}
      {iconoDerecha && !cargando && <Icono nombre={iconoDerecha} />}
    </button>
  )
}
