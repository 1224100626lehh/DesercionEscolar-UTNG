import { clasificarRiesgo, ETIQUETA_NIVEL, formatearPorcentaje, limitarPorcentaje } from '../../dominio/reglas'
import { cn, estiloPorPorcentaje } from './estilos'

interface Props {
  valor: number
  etiqueta?: string
  className?: string
}

/** Barra horizontal de 0–100 % coloreada según la banda de riesgo. */
export function BarraPorcentaje({ valor, etiqueta, className }: Props) {
  const p = limitarPorcentaje(valor)
  const estilo = estiloPorPorcentaje(p)
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {etiqueta && (
        <div className="flex items-baseline justify-between gap-2 text-sm">
          <span className="font-medium text-tinta-600">{etiqueta}</span>
          <span className={cn('font-bold tabular-nums', estilo.texto)}>{formatearPorcentaje(p)}</span>
        </div>
      )}
      <div
        role="progressbar"
        aria-valuenow={p}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={etiqueta ?? 'Porcentaje'}
        aria-valuetext={`${formatearPorcentaje(p)}, ${ETIQUETA_NIVEL[clasificarRiesgo(p)]}`}
        className="h-2 w-full overflow-hidden rounded-full bg-tinta-100"
      >
        <div className={cn('h-full rounded-full transition-[width] duration-500 ease-out', estilo.relleno)} style={{ width: `${p}%` }} />
      </div>
    </div>
  )
}

/** Anillo con el porcentaje al centro, para tarjetas de resumen. */
export function AnilloPorcentaje({ valor, etiqueta, className, tamano = 96 }: Props & { tamano?: number }) {
  const p = limitarPorcentaje(valor)
  const estilo = estiloPorPorcentaje(p)
  const grosor = 8
  const radio = (tamano - grosor) / 2
  const circunferencia = 2 * Math.PI * radio
  return (
    <div
      className={cn('relative inline-grid place-items-center', className)}
      style={{ width: tamano, height: tamano }}
      role="img"
      aria-label={`${etiqueta ?? 'Cumplimiento'}: ${formatearPorcentaje(p)}, ${ETIQUETA_NIVEL[clasificarRiesgo(p)]}`}
    >
      <svg width={tamano} height={tamano} className="-rotate-90" aria-hidden>
        <circle cx={tamano / 2} cy={tamano / 2} r={radio} fill="none" strokeWidth={grosor} className="stroke-tinta-100" />
        <circle
          cx={tamano / 2}
          cy={tamano / 2}
          r={radio}
          fill="none"
          strokeWidth={grosor}
          strokeLinecap="round"
          strokeDasharray={circunferencia}
          strokeDashoffset={circunferencia * (1 - p / 100)}
          className={cn('transition-[stroke-dashoffset] duration-700 ease-out', estilo.trazo)}
        />
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">
        <span className={cn('text-xl font-extrabold tabular-nums', estilo.texto)}>{formatearPorcentaje(p)}</span>
        {etiqueta && <span className="text-[11px] font-medium text-tinta-500">{etiqueta}</span>}
      </div>
    </div>
  )
}
