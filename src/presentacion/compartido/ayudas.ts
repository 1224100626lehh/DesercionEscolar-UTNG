import { useCallback, useEffect, useState } from 'react'
import { ErrorValidacion } from '../../dominio/errores'

/** Mensaje legible para cualquier error lanzado por un caso de uso. */
export function mensajeDeError(error: unknown): string {
  if (error instanceof Error) return error.message
  return 'Algo salió mal. Intenta de nuevo.'
}

/** Errores por campo (ErrorValidacion del dominio) o {} si no aplica. */
export function camposDeError(error: unknown): Record<string, string> {
  return error instanceof ErrorValidacion ? error.campos : {}
}

/** Fecha ISO → "7 sept 2026" (sin datos del estudiante, solo formato). */
export function formatearFecha(iso: string): string {
  const f = new Date(iso)
  if (Number.isNaN(f.getTime())) return iso.slice(0, 10)
  return f.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' })
}

/** Hoy en formato YYYY-MM-DD (hora local), para inputs type=date. */
export function hoyParaInput(): string {
  return new Date().toLocaleDateString('en-CA')
}

interface Carga<T> {
  datos: T | null
  cargando: boolean
  error: string | null
  recargar: () => void
}

/**
 * Patrón de carga de todas las pantallas: cargando → datos | error (con reintento).
 * `cargar` debe ser estable o cambiar solo cuando cambian las dependencias.
 */
export function useCarga<T>(cargar: () => Promise<T>, dependencias: unknown[]): Carga<T> {
  const [intento, setIntento] = useState(0)
  const clave = `${JSON.stringify(dependencias)}#${intento}`
  const [resultado, setResultado] = useState<{ clave: string; datos: T | null; error: string | null }>({
    clave: '',
    datos: null,
    error: null,
  })

  const recargar = useCallback(() => setIntento((n) => n + 1), [])

  useEffect(() => {
    let vigente = true
    cargar()
      .then((datos) => {
        if (vigente) setResultado({ clave, datos, error: null })
      })
      .catch((err: unknown) => {
        if (vigente) setResultado({ clave, datos: null, error: mensajeDeError(err) })
      })
    return () => {
      vigente = false
    }
    // La identidad de `cargar` cambia en cada render; manda `clave` (dependencias + intento).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clave])

  const vigente = resultado.clave === clave
  return {
    datos: vigente ? resultado.datos : null,
    cargando: !vigente,
    error: vigente ? resultado.error : null,
    recargar,
  }
}
