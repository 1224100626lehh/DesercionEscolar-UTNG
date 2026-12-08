import { cn } from './estilos'

interface Props {
  /** Nombre del icono de Material Symbols, p. ej. "warning". */
  nombre: string
  className?: string
  relleno?: boolean
  /** Si se da, el icono deja de ser decorativo y se anuncia a lectores de pantalla. */
  etiqueta?: string
}

export function Icono({ nombre, className, relleno, etiqueta }: Props) {
  return (
    <span
      className={cn('material-symbols-rounded shrink-0 text-[1.25em]', relleno && 'relleno', className)}
      aria-hidden={etiqueta ? undefined : true}
      role={etiqueta ? 'img' : undefined}
      aria-label={etiqueta}
    >
      {nombre}
    </span>
  )
}
