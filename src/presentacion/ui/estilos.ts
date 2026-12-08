import { clasificarRiesgo, type NivelRiesgo } from '../../dominio/reglas'

/** Une clases ignorando valores vacíos. */
export function cn(...clases: (string | false | null | undefined)[]): string {
  return clases.filter(Boolean).join(' ')
}

export interface EstiloRiesgo {
  icono: string
  texto: string
  fondo: string
  borde: string
  relleno: string // barra / anillo
  trazo: string // stroke SVG
}

/** Un solo mapa de colores por nivel de riesgo para toda la app. */
export const ESTILO_RIESGO: Record<NivelRiesgo, EstiloRiesgo> = {
  fuera_de_riesgo: {
    icono: 'check_circle',
    texto: 'text-exito-700',
    fondo: 'bg-exito-50',
    borde: 'border-exito-100',
    relleno: 'bg-exito-500',
    trazo: 'stroke-exito-500',
  },
  riesgo_medio: {
    icono: 'error',
    texto: 'text-aviso-700',
    fondo: 'bg-aviso-50',
    borde: 'border-aviso-100',
    relleno: 'bg-aviso-500',
    trazo: 'stroke-aviso-500',
  },
  riesgo_alto: {
    icono: 'priority_high',
    texto: 'text-peligro-700',
    fondo: 'bg-peligro-50',
    borde: 'border-peligro-100',
    relleno: 'bg-peligro-500',
    trazo: 'stroke-peligro-500',
  },
}

export function estiloPorPorcentaje(porcentaje: number): EstiloRiesgo {
  return ESTILO_RIESGO[clasificarRiesgo(porcentaje)]
}

/** Altura y radio compartidos por botones, campos y selectores. */
export const CONTROL = {
  sm: 'h-8 px-3 text-sm',
  md: 'h-10 px-4 text-sm',
} as const
