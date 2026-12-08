import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { casosUso } from '../../infraestructura/contenedor'
import type { Alerta } from '../../dominio/entidades'
import { ETIQUETA_NIVEL, formatearPorcentaje, type NivelRiesgo } from '../../dominio/reglas'
import {
  Aviso,
  Boton,
  Cargando,
  EstadoError,
  EstadoVacio,
  Icono,
  InsigniaRiesgo,
  ListaFactores,
  Selector,
  Tarjeta,
} from '../ui'
import { useSesion } from '../auth/ganchos-sesion'
import { formatearFecha, mensajeDeError, useCarga } from '../compartido/ayudas'
import { RUTAS } from '../paginas/rutas'

const ETIQUETA_ESTADO: Record<Alerta['estado'], string> = {
  nueva: 'Nueva',
  en_seguimiento: 'En seguimiento',
  atendida: 'Atendida',
}

export function ListaAlertas() {
  const { sesion } = useSesion()
  const [nivel, setNivel] = useState('')
  const [estado, setEstado] = useState('')
  const [semana, setSemana] = useState('')

  const carga = useCarga(async () => {
    if (!sesion) throw new Error('Sin sesión.')
    const [alertas, resumenes] = await Promise.all([
      casosUso.listarAlertas(sesion, semana ? { semana: Number(semana) } : undefined),
      casosUso.listarMisEstudiantes(sesion),
    ])
    const nombres = new Map(resumenes.map((r) => [r.estudiante.id, r.estudiante.nombre]))
    return { alertas, nombres }
  }, [sesion?.tutor.id, semana])

  const filtradas = useMemo(
    () =>
      (carga.datos?.alertas ?? []).filter(
        (a) => (!nivel || a.nivel === nivel) && (!estado || a.estado === estado),
      ),
    [carga.datos, nivel, estado],
  )

  return (
    <div className="animate__animated animate__fadeIn flex flex-col gap-5">
      <div>
        <h1 className="text-2xl sm:text-3xl">Alertas</h1>
        <p className="mt-1 text-sm text-tinta-500">
          Cada alerta explica qué factores observables la generaron. Nada se comunica al estudiante ni a otros tutores.
        </p>
      </div>

      <Tarjeta sinRelleno className="p-4">
        <div className="grid gap-3 sm:grid-cols-3">
          <Selector
            etiqueta="Nivel"
            marcador="Todos"
            value={nivel}
            opciones={(['riesgo_medio', 'riesgo_alto'] as NivelRiesgo[]).map((n) => ({ valor: n, texto: ETIQUETA_NIVEL[n] }))}
            onChange={(e) => setNivel(e.target.value)}
          />
          <Selector
            etiqueta="Estado"
            marcador="Todos"
            value={estado}
            opciones={(['nueva', 'en_seguimiento', 'atendida'] as Alerta['estado'][]).map((e) => ({ valor: e, texto: ETIQUETA_ESTADO[e] }))}
            onChange={(e) => setEstado(e.target.value)}
          />
          <Selector
            etiqueta="Semana"
            marcador="Todas"
            value={semana}
            opciones={[1, 2, 3, 4, 5, 6].map((s) => ({ valor: String(s), texto: `Semana ${s}` }))}
            onChange={(e) => setSemana(e.target.value)}
          />
        </div>
      </Tarjeta>

      {carga.cargando ? (
        <Cargando texto="Cargando alertas…" />
      ) : carga.error ? (
        <EstadoError descripcion={carga.error} alReintentar={carga.recargar} />
      ) : filtradas.length === 0 ? (
        <EstadoVacio
          icono="notifications_off"
          titulo="Sin alertas con estos criterios"
          descripcion="Cuando un estudiante quede entre 60 % y 79 % (riesgo medio) o por debajo del 60 % (riesgo alto), su alerta aparecerá aquí."
        />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {filtradas.map((alerta) => (
            <li key={alerta.id}>
              <Link to={RUTAS.alerta(alerta.id)} className="block h-full">
                <Tarjeta className="h-full transition-colors hover:border-marca-200">
                  <div className="flex flex-wrap items-center gap-2">
                    <InsigniaRiesgo nivel={alerta.nivel} />
                    <span className="text-xs font-semibold text-tinta-500 uppercase">{ETIQUETA_ESTADO[alerta.estado]}</span>
                    <span className="ml-auto text-lg font-extrabold text-tinta-900 tabular-nums">
                      {formatearPorcentaje(alerta.porcentaje)}
                    </span>
                  </div>
                  <p className="mt-2 font-semibold text-tinta-900">
                    {carga.datos?.nombres.get(alerta.estudianteId) ?? 'Estudiante'}
                  </p>
                  <p className="mt-0.5 text-sm text-tinta-500">
                    Semana {alerta.semana} · {formatearFecha(alerta.fecha)}
                    {!alerta.derechoEvaluacion && ' · Sin derecho a evaluación (< 85 % de asistencia)'}
                  </p>
                  <p className="mt-2 line-clamp-2 text-sm text-tinta-600">
                    {alerta.factores[0]?.descripcion ?? 'Alerta generada por la regla de seguimiento semanal.'}
                  </p>
                </Tarjeta>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function DetalleAlerta() {
  const { sesion } = useSesion()
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const [aviso, setAviso] = useState<string | null>(null)
  const [errorAccion, setErrorAccion] = useState<string | null>(null)
  const [procesando, setProcesando] = useState(false)

  const carga = useCarga(async () => {
    if (!sesion) throw new Error('Sin sesión.')
    return casosUso.consultarAlerta(sesion, id)
  }, [id, sesion?.tutor.id])

  if (carga.cargando) return <Cargando texto="Cargando la alerta…" />
  if (carga.error) return <EstadoError descripcion={carga.error} alReintentar={carga.recargar} />
  const { alerta, estudiante, intervenciones } = carga.datos!

  async function marcarAtendida() {
    if (!sesion) return
    setProcesando(true)
    setErrorAccion(null)
    try {
      await casosUso.marcarAlertaAtendida(sesion, id)
      setAviso('Alerta marcada como atendida.')
      carga.recargar()
    } catch (err) {
      setErrorAccion(mensajeDeError(err))
    } finally {
      setProcesando(false)
    }
  }

  return (
    <div className="animate__animated animate__fadeIn flex flex-col gap-5">
      <nav aria-label="Migas de pan" className="flex items-center gap-1.5 text-sm text-tinta-500">
        <Link to={RUTAS.alertas} className="font-medium text-marca-700 hover:underline">Alertas</Link>
        <Icono nombre="chevron_right" className="text-base" />
        <span aria-current="page" className="font-semibold text-tinta-900">Detalle de la alerta</span>
      </nav>

      {aviso && <Aviso tipo="exito" alCerrar={() => setAviso(null)}>{aviso}</Aviso>}
      {errorAccion && <Aviso tipo="error" alCerrar={() => setErrorAccion(null)}>{errorAccion}</Aviso>}

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl">
            Semana {alerta.semana} · {formatearPorcentaje(alerta.porcentaje)}
          </h1>
          <p className="mt-1 text-sm text-tinta-500">
            {estudiante.nombre} ({estudiante.matricula}) · {formatearFecha(alerta.fecha)} · Estado: {ETIQUETA_ESTADO[alerta.estado]}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <InsigniaRiesgo nivel={alerta.nivel} />
          {!alerta.derechoEvaluacion && (
            <span className="inline-flex h-6 items-center gap-1 rounded-full border border-peligro-100 bg-white px-2.5 text-xs font-semibold text-peligro-700">
              <Icono nombre="event_busy" className="text-sm" /> Sin derecho a evaluación
            </span>
          )}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Tarjeta titulo="¿Por qué se generó esta alerta?" descripcion="Factores observables, de mayor a menor influencia">
          <ListaFactores factores={alerta.factores} />
        </Tarjeta>

        <Tarjeta titulo="Regla de respaldo aplicada">
          <p className="text-sm leading-relaxed text-tinta-600">
            G ≡ (A ∧ P) ∨ T → <strong className="text-tinta-900">{alerta.logica.G ? 'verdadera' : 'falsa'}</strong>
          </p>
          <ul className="mt-3 flex flex-col gap-2 text-sm text-tinta-600">
            <li>A · Asistencia menor al 70 %: <strong>{alerta.logica.A ? 'sí' : 'no'}</strong></li>
            <li>P · 2 o más parciales reprobados: <strong>{alerta.logica.P ? 'sí' : 'no'}</strong></li>
            <li>T · 3 semanas sin entregar: <strong>{alerta.logica.T ? 'sí' : 'no'}</strong></li>
          </ul>
          <p className="mt-3 border-t border-tinta-100 pt-3 text-xs text-tinta-500">
            Versión del modelo: {alerta.versionModelo}. El porcentaje de la alerta salió del Motor IA con esas mismas reglas.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Boton icono="edit_note" onClick={() => navigate(`${RUTAS.nuevaIntervencion}?estudianteId=${estudiante.id}&alertaId=${alerta.id}`)}>
              Registrar intervención
            </Boton>
            {alerta.estado !== 'atendida' && (
              <Boton variante="secundario" icono="task_alt" cargando={procesando} onClick={marcarAtendida}>
                Marcar como atendida
              </Boton>
            )}
            <Link to={RUTAS.estudiante(estudiante.id)}>
              <Boton variante="fantasma" icono="person">Ver estudiante</Boton>
            </Link>
          </div>
        </Tarjeta>
      </div>

      <Tarjeta titulo="Intervenciones ligadas a esta alerta" sinRelleno>
        {intervenciones.length === 0 ? (
          <p className="px-5 py-6 text-sm text-tinta-500">Aún no registraste una intervención para esta alerta.</p>
        ) : (
          <ul className="divide-y divide-tinta-100">
            {intervenciones.map((i) => (
              <li key={i.id} className="px-5 py-4">
                <p className="text-sm">
                  <strong className="text-tinta-900">{i.tipo}</strong> · {formatearFecha(i.fecha)}
                </p>
                <p className="mt-1 text-sm text-tinta-600">{i.nota}</p>
              </li>
            ))}
          </ul>
        )}
      </Tarjeta>
    </div>
  )
}
