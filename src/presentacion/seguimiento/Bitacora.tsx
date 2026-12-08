import { useMemo, useState } from 'react'
import { casosUso } from '../../infraestructura/contenedor'
import type { EntradaBitacora } from '../../dominio/entidades'
import { ETIQUETA_NIVEL, formatearPorcentaje, type NivelRiesgo } from '../../dominio/reglas'
import { Cargando, EstadoError, EstadoVacio, Selector, Tarjeta } from '../ui'
import { useSesion } from '../auth/ganchos-sesion'
import { formatearFecha, useCarga } from '../compartido/ayudas'

const ETIQUETAS_ACCION: Record<EntradaBitacora['accion'], string> = {
  alerta_generada: 'Alerta generada',
  alerta_consultada: 'Alerta consultada',
  intervencion_registrada: 'Intervención registrada',
  registro_capturado: 'Semana capturada',
  inicio_sesion: 'Inicio de sesión',
  cierre_sesion: 'Cierre de sesión',
  estudiante_registrado: 'Estudiante registrado',
  estudiante_actualizado: 'Estudiante actualizado',
  estudiante_desactivado: 'Estudiante desactivado',
}

const CLAVES_PORCENTAJE = new Set(['asistencia', 'entregas', 'promedioParcial', 'porcentaje', 'umbralDerechoEvaluacion'])
const ETIQUETAS_CLAVE: Record<string, string> = {
  semana: 'Semana',
  asistencia: 'Asistencia',
  entregas: 'Entregas a tiempo',
  promedioParcial: 'Promedio parcial',
  porcentaje: 'Porcentaje global',
  nivel: 'Banda',
  G: 'G (A ∧ P) ∨ T',
  umbralDerechoEvaluacion: 'Umbral de derecho',
  versionModelo: 'Versión del modelo',
  tipo: 'Tipo',
  cuatrimestre: 'Cuatrimestre',
  grupo: 'Grupo',
  edicion: 'Edición',
}

function valorDetalle(clave: string, valor: string | number | boolean): string {
  if (CLAVES_PORCENTAJE.has(clave) && typeof valor === 'number') return formatearPorcentaje(valor)
  if (clave === 'nivel' && typeof valor === 'string') return ETIQUETA_NIVEL[valor as NivelRiesgo] ?? valor
  if (typeof valor === 'boolean') return valor ? 'Sí' : 'No'
  return String(valor)
}

/** Bitácora de trazabilidad RF4 (solo coordinación): fecha, variables, umbral y versión del modelo. */
export function Bitacora() {
  const { sesion } = useSesion()
  const [accion, setAccion] = useState('')
  const [busqueda, setBusqueda] = useState('')

  const carga = useCarga(async () => {
    if (!sesion) throw new Error('Sin sesión.')
    const [entradas, resumenes, tutores] = await Promise.all([
      casosUso.consultarBitacora(sesion),
      casosUso.listarMisEstudiantes(sesion).catch(() => []),
      casosUso.listarTutores(sesion).catch(() => []),
    ])
    return {
      entradas,
      estudiantes: new Map(resumenes.map((r) => [r.estudiante.id, r.estudiante.nombre])),
      tutores: new Map(tutores.map((t) => [t.id, t.nombre])),
    }
  }, [sesion?.tutor.id])

  const filtradas = useMemo(() => {
    const texto = busqueda.trim().toLowerCase()
    return (carga.datos?.entradas ?? []).filter((e) => {
      const nombreEst = e.estudianteId ? (carga.datos?.estudiantes.get(e.estudianteId) ?? '') : ''
      return (
        (!accion || e.accion === accion) &&
        (!texto || `${nombreEst} ${e.estudianteId ?? ''}`.toLowerCase().includes(texto))
      )
    })
  }, [carga.datos, accion, busqueda])

  const detalleTexto = (e: EntradaBitacora) =>
    Object.entries(e.detalle)
      .map(([clave, valor]) => `${ETIQUETAS_CLAVE[clave] ?? clave}: ${valorDetalle(clave, valor)}`)
      .join(' · ')

  return (
    <div className="animate__animated animate__fadeIn flex flex-col gap-5">
      <div>
        <h1 className="text-2xl sm:text-3xl">Bitácora de trazabilidad</h1>
        <p className="mt-1 text-sm text-tinta-500">
          Registro RF4 de solo lectura: fecha, variables consideradas, umbral aplicado y versión del modelo en cada evento.
        </p>
      </div>

      <Tarjeta sinRelleno className="p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="buscar-bitacora" className="text-sm font-semibold text-tinta-700">Buscar por estudiante</label>
            <input
              id="buscar-bitacora"
              type="search"
              placeholder="Nombre del estudiante…"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="h-10 w-full rounded-xl border border-tinta-200 bg-white px-4 text-sm text-tinta-900 placeholder:text-tinta-400 focus:border-marca-500 focus:ring-4 focus:ring-marca-100 focus:outline-none"
            />
          </div>
          <Selector
            etiqueta="Tipo de evento"
            marcador="Todos"
            value={accion}
            opciones={(Object.keys(ETIQUETAS_ACCION) as EntradaBitacora['accion'][]).map((a) => ({ valor: a, texto: ETIQUETAS_ACCION[a] }))}
            onChange={(e) => setAccion(e.target.value)}
          />
        </div>
      </Tarjeta>

      {carga.cargando ? (
        <Cargando texto="Cargando la bitácora…" />
      ) : carga.error ? (
        <EstadoError descripcion={carga.error} alReintentar={carga.recargar} />
      ) : filtradas.length === 0 ? (
        <EstadoVacio icono="history" titulo="Sin eventos con estos criterios" descripcion="Cuando se registren semanas, alertas o intervenciones, quedarán aquí con su detalle." />
      ) : (
        <>
          {/* Escritorio: tabla */}
          <div className="hidden overflow-hidden rounded-2xl border border-tinta-200 bg-white shadow-tarjeta md:block">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-tinta-100 bg-tinta-50 text-xs text-tinta-500 uppercase">
                  <th className="px-5 py-3 font-semibold">Fecha</th>
                  <th className="px-5 py-3 font-semibold">Evento</th>
                  <th className="px-5 py-3 font-semibold">Estudiante</th>
                  <th className="px-5 py-3 font-semibold">Detalle (variables · umbral · modelo)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-tinta-100">
                {filtradas.map((e) => (
                  <tr key={e.id} className="hover:bg-tinta-50">
                    <td className="px-5 py-3 whitespace-nowrap text-tinta-600">{formatearFecha(e.fecha)}</td>
                    <td className="px-5 py-3 font-semibold text-tinta-900">{ETIQUETAS_ACCION[e.accion]}</td>
                    <td className="px-5 py-3 text-tinta-600">
                      {e.estudianteId ? (carga.datos?.estudiantes.get(e.estudianteId) ?? e.estudianteId) : '—'}
                    </td>
                    <td className="px-5 py-3 text-tinta-600">{detalleTexto(e) || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Móvil: tarjetas */}
          <ul className="flex flex-col gap-3 md:hidden">
            {filtradas.map((e) => (
              <li key={e.id}>
                <Tarjeta>
                  <p className="font-semibold text-tinta-900">{ETIQUETAS_ACCION[e.accion]}</p>
                  <p className="mt-0.5 text-xs text-tinta-500">
                    {formatearFecha(e.fecha)}
                    {e.estudianteId ? ` · ${carga.datos?.estudiantes.get(e.estudianteId) ?? e.estudianteId}` : ''}
                  </p>
                  {detalleTexto(e) && <p className="mt-2 text-sm text-tinta-600">{detalleTexto(e)}</p>}
                </Tarjeta>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
