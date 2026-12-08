import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import type { ReglaCampo } from '../../dominio/reglas-campos'
import { CONTROL, cn } from './estilos'
import { Icono } from './Icono'

/**
 * Campos de formulario. Si se pasa `regla` (de src/dominio/reglas-campos.ts),
 * la etiqueta, `required`, `min`, `max` y `maxLength` salen de ahí.
 */
interface Base {
  etiqueta?: string
  ayuda?: string
  error?: string
  regla?: ReglaCampo
}

function atributosDeRegla(regla?: ReglaCampo) {
  if (!regla) return {}
  const porcentaje = regla.tipo === 'porcentaje'
  return {
    required: regla.obligatorio,
    minLength: regla.longitudMinima,
    maxLength: regla.longitudMaxima,
    min: porcentaje ? (regla.minimo ?? 0) : regla.minimo,
    max: porcentaje ? (regla.maximo ?? 100) : regla.maximo,
  }
}

function tipoInput(regla?: ReglaCampo, tipo?: string) {
  if (tipo) return tipo
  switch (regla?.tipo) {
    case 'correo':
      return 'email'
    case 'contrasena':
      return 'password'
    case 'entero':
    case 'decimal':
    case 'porcentaje':
      return 'number'
    default:
      return 'text'
  }
}

function Envoltura({
  id,
  etiqueta,
  obligatorio,
  ayuda,
  error,
  children,
}: {
  id: string
  etiqueta?: string
  obligatorio?: boolean
  ayuda?: string
  error?: string
  children: ReactNode
}) {
  return (
    <div className="flex flex-col gap-1.5">
      {etiqueta && (
        <label htmlFor={id} className="text-sm font-semibold text-tinta-700">
          {etiqueta}
          {obligatorio && (
            <span className="ml-0.5 text-peligro-600" aria-hidden>
              *
            </span>
          )}
        </label>
      )}
      {children}
      {error ? (
        <p id={`${id}-msg`} className="animate__animated animate__fadeIn flex items-center gap-1 text-xs font-medium text-peligro-600">
          <Icono nombre="error" relleno className="text-sm" />
          {error}
        </p>
      ) : (
        ayuda && (
          <p id={`${id}-msg`} className="text-xs text-tinta-500">
            {ayuda}
          </p>
        )
      )}
    </div>
  )
}

const CLASE_CONTROL = (error?: string) =>
  cn(
    'w-full rounded-xl border bg-white text-tinta-900 placeholder:text-tinta-400',
    'transition-colors duration-150 focus:outline-none focus:ring-4',
    'disabled:cursor-not-allowed disabled:bg-tinta-50 disabled:text-tinta-400',
    error
      ? 'border-peligro-500 focus:border-peligro-500 focus:ring-peligro-100'
      : 'border-tinta-200 hover:border-tinta-300 focus:border-marca-500 focus:ring-marca-100',
  )

// ---------- CampoTexto ----------
type PropsTexto = Base & Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> & { icono?: string; sufijo?: string }

export function CampoTexto({ etiqueta, ayuda, error, regla, icono, sufijo, id, type, className, ...resto }: PropsTexto) {
  const autoId = useId()
  const idCampo = id ?? autoId
  const tipo = tipoInput(regla, type)
  const sufijoFinal = sufijo ?? (regla?.tipo === 'porcentaje' ? '%' : undefined)
  return (
    <Envoltura id={idCampo} etiqueta={etiqueta ?? regla?.etiqueta} obligatorio={regla?.obligatorio ?? resto.required} ayuda={ayuda} error={error}>
      <div className="relative">
        {icono && <Icono nombre={icono} className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-tinta-400" />}
        <input
          id={idCampo}
          type={tipo}
          step={regla?.tipo === 'decimal' || regla?.tipo === 'porcentaje' ? 'any' : undefined}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || ayuda ? `${idCampo}-msg` : undefined}
          className={cn(CLASE_CONTROL(error), CONTROL.md, icono && 'pl-10', sufijoFinal && 'pr-10', className)}
          {...atributosDeRegla(regla)}
          {...resto}
        />
        {sufijoFinal && (
          <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm font-semibold text-tinta-400">
            {sufijoFinal}
          </span>
        )}
      </div>
    </Envoltura>
  )
}

// ---------- AreaTexto ----------
type PropsArea = Base & TextareaHTMLAttributes<HTMLTextAreaElement>

export function AreaTexto({ etiqueta, ayuda, error, regla, id, className, ...resto }: PropsArea) {
  const autoId = useId()
  const idCampo = id ?? autoId
  const largo = typeof resto.value === 'string' ? resto.value.length : undefined
  const max = regla?.longitudMaxima ?? resto.maxLength
  return (
    <Envoltura id={idCampo} etiqueta={etiqueta ?? regla?.etiqueta} obligatorio={regla?.obligatorio ?? resto.required} ayuda={ayuda} error={error}>
      <textarea
        id={idCampo}
        rows={4}
        aria-invalid={error ? true : undefined}
        aria-describedby={error || ayuda ? `${idCampo}-msg` : undefined}
        className={cn(CLASE_CONTROL(error), 'min-h-24 resize-y px-4 py-2.5 text-sm', className)}
        {...atributosDeRegla(regla)}
        {...resto}
      />
      {largo !== undefined && max && (
        <span className="self-end text-xs text-tinta-400 tabular-nums">
          {largo} / {max}
        </span>
      )}
    </Envoltura>
  )
}

// ---------- Selector ----------
type PropsSelector = Base &
  SelectHTMLAttributes<HTMLSelectElement> & {
    opciones?: readonly (string | { valor: string; texto: string })[]
    marcador?: string
  }

export function Selector({ etiqueta, ayuda, error, regla, opciones, marcador = 'Selecciona una opción', id, className, ...resto }: PropsSelector) {
  const autoId = useId()
  const idCampo = id ?? autoId
  const lista = (opciones ?? regla?.opciones ?? []).map((o) => (typeof o === 'string' ? { valor: o, texto: o } : o))
  return (
    <Envoltura id={idCampo} etiqueta={etiqueta ?? regla?.etiqueta} obligatorio={regla?.obligatorio ?? resto.required} ayuda={ayuda} error={error}>
      <div className="relative">
        <select
          id={idCampo}
          required={regla?.obligatorio}
          aria-invalid={error ? true : undefined}
          aria-describedby={error || ayuda ? `${idCampo}-msg` : undefined}
          className={cn(CLASE_CONTROL(error), CONTROL.md, 'appearance-none pr-10', className)}
          {...resto}
        >
          <option value="" disabled>
            {marcador}
          </option>
          {lista.map((o) => (
            <option key={o.valor} value={o.valor}>
              {o.texto}
            </option>
          ))}
        </select>
        <Icono nombre="expand_more" className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-tinta-400" />
      </div>
    </Envoltura>
  )
}
