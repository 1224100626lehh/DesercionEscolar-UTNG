import { useState } from 'react'
import { Link } from 'react-router-dom'
import { casosUso } from '../../infraestructura/contenedor'
import { ETIQUETA_NIVEL, formatearPorcentaje, type NivelRiesgo } from '../../dominio/reglas'
import { Aviso, Boton, Cargando, InsigniaRiesgo, Tarjeta, cn } from '../ui'
import { usePermisos, useSesion } from '../auth/ganchos-sesion'
import { useCarga, formatearFecha } from '../compartido/ayudas'
import { RUTAS } from './rutas'

const ORDEN_BANDAS: NivelRiesgo[] = ['fuera_de_riesgo', 'riesgo_medio', 'riesgo_alto']

/** Dashboard (06). Tutor: totales por banda en %; Coordinación: totales sin detalle de riesgo. */
export function Dashboard() {
  const { sesion } = useSesion()
  const { puede, esCoordinador } = usePermisos()
  const [aviso, setAviso] = useState<string | null>(null)

  const carga = useCarga(async () => {
    if (!sesion) throw new Error('Sin sesión.')
    const [resumenes, alertas, tutores] = await Promise.all([
      casosUso.listarMisEstudiantes(sesion),
      casosUso.listarAlertas(sesion),
      esCoordinador ? casosUso.listarTutores(sesion) : Promise.resolve([]),
    ])
    return { resumenes, alertas, tutores }
  }, [sesion?.tutor.id, esCoordinador])

  if (carga.cargando) return <Cargando texto="Calculando porcentajes de la semana…" />
  if (carga.error)
    return (
      <div>
        <Aviso tipo="error" titulo="No pudimos cargar el panel">{carga.error}</Aviso>
        <Boton className="mt-4" variante="secundario" icono="refresh" onClick={carga.recargar}>Reintentar</Boton>
      </div>
    )

  const { resumenes, alertas, tutores } = carga.datos!
  const nuevas = alertas.filter((a) => a.estado === 'nueva')

  return (
    <div className="animate__animated animate__fadeIn flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-marca-600">
            {esCoordinador ? 'Coordinación' : 'Mi grupo'} · Semana actual
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl">
            {esCoordinador ? 'Resumen general' : `Hola, ${sesion?.tutor.nombre.replace(/^(Mtra\.|Mtro\.|Dra\.|Dr\.)\s*/, '').split(' ')[0]}`}
          </h1>
          <p className="mt-1 max-w-xl text-sm text-tinta-500">
            {esCoordinador
              ? 'Totales del programa. El detalle por estudiante en porcentajes lo consulta cada tutor asignado.'
              : 'Estudiantes que podrían necesitar acompañamiento esta semana, con el porqué de cada aviso.'}
          </p>
        </div>
        {puede('estudiantes.agregar') && (
          <Link to={RUTAS.nuevoEstudiante}>
            <Boton icono="person_add">Agregar estudiante</Boton>
          </Link>
        )}
      </div>

      {aviso && (
        <Aviso tipo="exito" alCerrar={() => setAviso(null)}>{aviso}</Aviso>
      )}

      {esCoordinador ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <Tarjeta titulo="Tutores registrados">
            <p className="text-3xl font-extrabold text-tinta-900 tabular-nums">{tutores.length}</p>
            <p className="mt-1 text-sm text-tinta-500">Con cuenta activa o desactivada.</p>
          </Tarjeta>
          <Tarjeta titulo="Estudiantes registrados">
            <p className="text-3xl font-extrabold text-tinta-900 tabular-nums">{resumenes.length}</p>
            <p className="mt-1 text-sm text-tinta-500">De 1.º a 3.º cuatrimestre.</p>
          </Tarjeta>
          <Tarjeta titulo="Alertas generadas">
            <p className="text-3xl font-extrabold text-tinta-900 tabular-nums">{alertas.length}</p>
            <p className="mt-1 text-sm text-tinta-500">{nuevas.length} sin atender por el tutor.</p>
          </Tarjeta>
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {ORDEN_BANDAS.map((nivel) => {
              const cantidad = resumenes.filter((r) => r.resultado?.nivel === nivel).length
              return (
                <Tarjeta key={nivel} className={cn(nivel === 'riesgo_alto' && cantidad > 0 && 'border-peligro-100')}>
                  <div className="flex items-center justify-between gap-2">
                    <InsigniaRiesgo nivel={nivel} />
                  </div>
                  <p className="mt-3 text-3xl font-extrabold text-tinta-900 tabular-nums">{cantidad}</p>
                  <p className="mt-1 text-xs text-tinta-500">
                    {nivel === 'fuera_de_riesgo' && '80 % – 100 % de cumplimiento'}
                    {nivel === 'riesgo_medio' && '60 % – 79 % · genera alerta'}
                    {nivel === 'riesgo_alto' && '0 % – 59 % · alerta prioritaria'}
                  </p>
                </Tarjeta>
              )
            })}
            <Tarjeta>
              <p className="text-sm font-semibold text-tinta-900">Sin derecho a evaluación</p>
              <p className="mt-3 text-3xl font-extrabold text-tinta-900 tabular-nums">
                {resumenes.filter((r) => r.ultimoRegistro && !r.resultado?.derechoEvaluacion).length}
              </p>
              <p className="mt-1 text-xs text-tinta-500">Asistencia menor al 85 %.</p>
            </Tarjeta>
            <Tarjeta>
              <p className="text-sm font-semibold text-tinta-900">Sin registros</p>
              <p className="mt-3 text-3xl font-extrabold text-tinta-900 tabular-nums">
                {resumenes.filter((r) => !r.resultado).length}
              </p>
              <p className="mt-1 text-xs text-tinta-500">Aún sin semana capturada; no es 0 %.</p>
            </Tarjeta>
          </div>

          <Tarjeta titulo="Alertas nuevas" descripcion="Las más recientes de la semana" sinRelleno>
            {nuevas.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-tinta-500">
                Sin alertas nuevas. Cuando un estudiante quede entre 60 % y 79 % o por debajo del 60 %, aparecerá aquí con sus factores.
              </p>
            ) : (
              <ul className="divide-y divide-tinta-100">
                {nuevas.slice(0, 5).map((alerta) => {
                  const fila = resumenes.find((r) => r.estudiante.id === alerta.estudianteId)
                  return (
                    <li key={alerta.id}>
                      <Link to={RUTAS.alerta(alerta.id)} className="flex flex-wrap items-center gap-3 px-5 py-4 transition-colors hover:bg-tinta-50">
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-tinta-900">
                            {fila?.estudiante.nombre ?? 'Estudiante'}
                          </span>
                          <span className="block text-xs text-tinta-500">
                            Semana {alerta.semana} · {formatearFecha(alerta.fecha)} · {formatearPorcentaje(alerta.porcentaje)}
                          </span>
                        </span>
                        <InsigniaRiesgo nivel={alerta.nivel} />
                      </Link>
                    </li>
                  )
                })}
              </ul>
            )}
          </Tarjeta>
        </>
      )}

      <p className="text-xs text-tinta-500">
        {ETIQUETA_NIVEL.fuera_de_riesgo}: 80 % – 100 % · Riesgo medio: 60 % – 79 % · Riesgo alto: 0 % – 59 % · Derecho a
        evaluación desde 85 % de asistencia. Todo se expresa en porcentajes.
      </p>
    </div>
  )
}
