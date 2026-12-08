import type { Factor } from '../../dominio/entidades'
import {
  ETIQUETA_NIVEL,
  formatearPorcentaje,
  tieneDerechoEvaluacion,
  UMBRAL_DERECHO_EVALUACION,
  type NivelRiesgo,
} from '../../dominio/reglas'
import { cn, ESTILO_RIESGO, estiloPorPorcentaje } from './estilos'
import { Icono } from './Icono'

/** Insignia del nivel: siempre texto + icono, nunca solo color. */
export function InsigniaRiesgo({ nivel, className }: { nivel: NivelRiesgo; className?: string }) {
  const e = ESTILO_RIESGO[nivel]
  return (
    <span
      className={cn(
        'inline-flex h-6 items-center gap-1 rounded-full border px-2.5 text-xs font-semibold whitespace-nowrap',
        e.fondo,
        e.borde,
        e.texto,
        className,
      )}
    >
      <Icono nombre={e.icono} relleno className="text-sm" />
      {ETIQUETA_NIVEL[nivel]}
    </span>
  )
}

/** Aviso cuando la asistencia baja del 85 % institucional. No se muestra si conserva el derecho. */
export function AvisoEvaluacion({ asistencia, className }: { asistencia: number; className?: string }) {
  if (tieneDerechoEvaluacion(asistencia)) return null
  return (
    <span
      className={cn(
        'inline-flex h-6 items-center gap-1 rounded-full border border-peligro-100 bg-white px-2.5 text-xs font-semibold whitespace-nowrap text-peligro-700',
        className,
      )}
      title={`Se requiere ${UMBRAL_DERECHO_EVALUACION} % de asistencia para presentar evaluaciones`}
    >
      <Icono nombre="event_busy" className="text-sm" />
      Sin derecho a evaluación
    </span>
  )
}

const ICONO_VARIABLE: Record<Factor['variable'], string> = {
  asistencia: 'event_available',
  entregas: 'assignment_turned_in',
  promedioParcial: 'grading',
}

/**
 * Explicabilidad (RNF2): qué variables empujaron el porcentaje, en lenguaje claro.
 * Los factores describen hechos observables, nunca a la persona.
 */
export function ListaFactores({ factores, className }: { factores: Factor[]; className?: string }) {
  if (factores.length === 0) return <p className="text-sm text-tinta-500">Sin factores que destacar esta semana.</p>
  const ordenados = [...factores].sort((a, b) => b.peso - a.peso)
  return (
    <ul className={cn('flex flex-col gap-3', className)}>
      {ordenados.map((f) => {
        const e = estiloPorPorcentaje(f.valor)
        return (
          <li key={f.variable} className="flex items-start gap-3">
            <span className={cn('grid size-9 shrink-0 place-items-center rounded-xl', e.fondo, e.texto)}>
              <Icono nombre={ICONO_VARIABLE[f.variable]} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <p className="text-sm font-medium text-tinta-900">{f.descripcion}</p>
                <span className={cn('text-sm font-bold tabular-nums', e.texto)}>{formatearPorcentaje(f.valor)}</span>
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-tinta-100">
                  <div className="h-full rounded-full bg-marca-500" style={{ width: `${Math.round(f.peso * 100)}%` }} />
                </div>
                <span className="w-24 text-right text-[11px] text-tinta-500 tabular-nums">
                  Influencia {Math.round(f.peso * 100)} %
                </span>
              </div>
            </div>
          </li>
        )
      })}
    </ul>
  )
}
