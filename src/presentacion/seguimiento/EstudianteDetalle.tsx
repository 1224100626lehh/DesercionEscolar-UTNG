import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { casosUso } from '../../infraestructura/contenedor'
import { SEMANA_MAXIMA, formatearPorcentaje } from '../../dominio/reglas'
import { ETIQUETA_ESTADO_INTERVENCION } from '../../dominio/entidades'
import {
  AnilloPorcentaje,
  Aviso,
  AvisoEvaluacion,
  BarraPorcentaje,
  Boton,
  Cargando,
  EstadoError,
  Icono,
  InsigniaRiesgo,
  ListaFactores,
  Tarjeta,
} from '../ui'
import { usePermisos, useSesion } from '../auth/ganchos-sesion'
import { formatearFecha, useCarga } from '../compartido/ayudas'
import { RUTAS } from '../paginas/rutas'

/**
 * Detalle del estudiante (05/06). La banda, el derecho y los factores los
 * entrega el Motor IA vía casos de uso; la pantalla no calcula nada.
 * La coordinación ve solo datos de registro, sin porcentajes ni bandas.
 */
export function EstudianteDetalle() {
  const { sesion } = useSesion()
  const { puede, esCoordinador } = usePermisos()
  const { id = '' } = useParams()
  const ubicacion = useLocation()
  const avisoInicial = (ubicacion.state as { aviso?: string } | null)?.aviso
  const [aviso, setAviso] = useState<string | null>(avisoInicial ?? null)

  const carga = useCarga(async () => {
    if (!sesion) throw new Error('Sin sesión.')
    const historial = await casosUso.consultarHistorial(sesion, id)
    const tutores = esCoordinador ? await casosUso.listarTutores(sesion).catch(() => []) : []
    return { ...historial, tutores }
  }, [id, sesion?.tutor.id, esCoordinador])

  if (carga.cargando) return <Cargando texto="Cargando detalle del estudiante…" />
  if (carga.error) return <EstadoError descripcion={carga.error} alReintentar={carga.recargar} />
  const { estudiante, evolucion, alertas, intervenciones, tutores } = carga.datos!
  const ultima = evolucion.at(-1)
  const nombreTutor = esCoordinador
    ? (tutores.find((t) => t.id === estudiante.tutorId)?.nombre ?? '—')
    : sesion?.tutor.nombre

  return (
    <div className="animate__animated animate__fadeIn flex flex-col gap-5">
      <nav aria-label="Migas de pan" className="flex items-center gap-1.5 text-sm text-tinta-500">
        <Link to={RUTAS.estudiantes} className="font-medium text-marca-700 hover:underline">Estudiantes</Link>
        <Icono nombre="chevron_right" className="text-base" />
        <span aria-current="page" className="font-semibold text-tinta-900">{estudiante.nombre}</span>
      </nav>

      {aviso && <Aviso tipo="exito" alCerrar={() => setAviso(null)}>{aviso}</Aviso>}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl">{estudiante.nombre}</h1>
          <p className="mt-1 text-sm text-tinta-500">
            {estudiante.matricula} · {estudiante.cuatrimestre}.º cuatrimestre · Grupo {estudiante.grupo}
          </p>
          <p className="text-sm text-tinta-500">Tutor asignado: <strong className="text-tinta-700">{nombreTutor}</strong></p>
        </div>
        <div className="flex flex-wrap gap-2">
          {puede('simulador.usar', estudiante.tutorId) && (
            <Link to={RUTAS.simuladorEstudiante(estudiante.id)}>
              <Boton icono="calculate">Registrar semana</Boton>
            </Link>
          )}
          {puede('estudiantes.editar', estudiante.tutorId) && (
            <Link to={RUTAS.editarEstudiante(estudiante.id)}>
              <Boton variante="secundario" icono="edit">Editar</Boton>
            </Link>
          )}
          {puede('intervenciones.gestionar', estudiante.tutorId) && (
            <Link to={`${RUTAS.nuevaIntervencion}?estudianteId=${estudiante.id}`}>
              <Boton variante="secundario" icono="edit_note">Registrar intervención</Boton>
            </Link>
          )}
        </div>
      </div>

      {esCoordinador ? (
        <Tarjeta titulo="Datos de registro">
          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <div><dt className="text-tinta-500">Número de control</dt><dd className="font-semibold text-tinta-900">{estudiante.matricula}</dd></div>
            <div><dt className="text-tinta-500">Correo institucional</dt><dd className="font-semibold text-tinta-900">{estudiante.correo || '—'}</dd></div>
            <div><dt className="text-tinta-500">Cuatrimestre</dt><dd className="font-semibold text-tinta-900">{estudiante.cuatrimestre}.º</dd></div>
            <div><dt className="text-tinta-500">Grupo</dt><dd className="font-semibold text-tinta-900">{estudiante.grupo}</dd></div>
          </dl>
          <p className="mt-4 text-sm text-tinta-500">
            Los porcentajes, bandas y alertas los consulta únicamente el tutor asignado.
          </p>
        </Tarjeta>
      ) : !ultima ? (
        <Tarjeta titulo="Sin registros todavía">
          <p className="text-sm text-tinta-600">
            Este estudiante aún no tiene semanas capturadas. Se muestra como «Sin registros»: un campo vacío nunca se trata como 0 %.
          </p>
          {puede('simulador.usar', estudiante.tutorId) && (
            <Link to={RUTAS.simuladorEstudiante(estudiante.id)} className="mt-4 inline-block">
              <Boton icono="calculate">Capturar la semana 1</Boton>
            </Link>
          )}
        </Tarjeta>
      ) : (
        <div className="grid gap-4 lg:grid-cols-3">
          <Tarjeta titulo={`Semana ${ultima.registro.semana} · ${formatearFecha(ultima.registro.fecha)}`}>
            <div className="flex flex-col items-center gap-3">
              <AnilloPorcentaje valor={ultima.resultado.porcentaje} etiqueta="Cumplimiento" />
              <div className="flex flex-wrap justify-center gap-2">
                <InsigniaRiesgo nivel={ultima.resultado.nivel} />
                <AvisoEvaluacion asistencia={ultima.registro.asistencia} />
              </div>
              <p className="text-center text-sm text-tinta-500">
                {ultima.resultado.derechoEvaluacion
                  ? `Con derecho a evaluación: asistencia de ${formatearPorcentaje(ultima.registro.asistencia)} (mínimo 85 %).`
                  : `Sin derecho a evaluación: asistencia de ${formatearPorcentaje(ultima.registro.asistencia)} (mínimo 85 %).`}
              </p>
            </div>
            <div className="mt-5 flex flex-col gap-3 border-t border-tinta-100 pt-4">
              <BarraPorcentaje valor={ultima.registro.asistencia} etiqueta="Asistencia" />
              <BarraPorcentaje valor={ultima.registro.entregas} etiqueta="Entregas a tiempo" />
              <BarraPorcentaje valor={ultima.registro.promedioParcial} etiqueta="Promedio del parcial" />
            </div>
          </Tarjeta>

          <Tarjeta titulo="¿Por qué este porcentaje?" descripcion="Factores observables, de mayor a menor influencia" className="lg:col-span-2">
            <ListaFactores factores={ultima.resultado.factores} />
            <div className="mt-4 rounded-xl bg-tinta-50 p-3 text-xs leading-relaxed text-tinta-600">
              <p className="font-semibold text-tinta-900">Regla de respaldo: G ≡ (A ∧ P) ∨ T</p>
              <p>
                A (asistencia menor al 70 %): <strong>{ultima.resultado.logica.A ? 'sí' : 'no'}</strong> · P (2 o más
                parciales reprobados): <strong>{ultima.resultado.logica.P ? 'sí' : 'no'}</strong> · T (3 semanas sin
                entregar): <strong>{ultima.resultado.logica.T ? 'sí' : 'no'}</strong> → G:{' '}
                <strong>{ultima.resultado.logica.G ? 'verdadera, se genera alerta' : 'falsa'}</strong>.
              </p>
            </div>
          </Tarjeta>
        </div>
      )}

      {!esCoordinador && (
        <div className="grid gap-4 lg:grid-cols-2">
          <Tarjeta titulo="Evolución semanal (semanas 1 a 6)" sinRelleno>
            <ol className="divide-y divide-tinta-100">
              {Array.from({ length: SEMANA_MAXIMA }, (_, i) => i + 1).map((semana) => {
                const fila = evolucion.find((e) => e.registro.semana === semana)
                return (
                  <li key={semana} className="flex items-center gap-3 px-5 py-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full bg-tinta-50 text-sm font-bold text-tinta-700">
                      {semana}
                    </span>
                    {fila ? (
                      <>
                        <span className="flex-1 text-sm font-semibold text-tinta-900 tabular-nums">
                          {formatearPorcentaje(fila.resultado.porcentaje)}
                          <span className="ml-2 font-normal text-tinta-500">
                            Asistencia {formatearPorcentaje(fila.registro.asistencia)} · Entregas {formatearPorcentaje(fila.registro.entregas)}
                          </span>
                        </span>
                        <InsigniaRiesgo nivel={fila.resultado.nivel} />
                      </>
                    ) : (
                      <span className="flex-1 text-sm text-tinta-400">Sin dato</span>
                    )}
                  </li>
                )
              })}
            </ol>
          </Tarjeta>

          <Tarjeta titulo="Alertas e intervenciones recientes">
            {alertas.length === 0 && intervenciones.length === 0 ? (
              <p className="text-sm text-tinta-500">Sin alertas ni intervenciones registradas para este estudiante.</p>
            ) : (
              <div className="flex flex-col gap-4">
                {alertas.slice(0, 3).map((a) => (
                  <Link key={a.id} to={RUTAS.alerta(a.id)} className="flex items-center gap-3 rounded-xl border border-tinta-100 px-4 py-3 transition-colors hover:bg-tinta-50">
                    <span className="flex-1 text-sm">
                      <strong className="text-tinta-900">Semana {a.semana}</strong> · {formatearPorcentaje(a.porcentaje)} · {formatearFecha(a.fecha)}
                    </span>
                    <InsigniaRiesgo nivel={a.nivel} />
                  </Link>
                ))}
                {intervenciones.slice(0, 3).map((intervencion) => (
                  <p key={intervencion.id} className="rounded-xl bg-tinta-50 px-4 py-3 text-sm text-tinta-600">
                    <strong className="text-tinta-900">{intervencion.tipo}</strong> · {ETIQUETA_ESTADO_INTERVENCION[intervencion.estado]} ·{' '}
                    {formatearFecha(intervencion.fecha)}
                    <span className="mt-1 block">{intervencion.nota}</span>
                  </p>
                ))}
              </div>
            )}
          </Tarjeta>
        </div>
      )}
    </div>
  )
}
