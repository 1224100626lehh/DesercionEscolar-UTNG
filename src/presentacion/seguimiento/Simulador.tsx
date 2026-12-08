import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { casosUso } from '../../infraestructura/contenedor'
import type { ResultadoRiesgo } from '../../dominio/motor-riesgo'
import { REGLAS_REGISTRO_SEMANAL } from '../../dominio/reglas-campos'
import {
  LIMITE_FUERA_DE_RIESGO,
  LIMITE_RIESGO_MEDIO,
  MINIMO_PARCIALES_REPROBADOS_P,
  SEMANAS_SIN_ENTREGAR_T,
  SEMANA_MAXIMA,
  UMBRAL_ASISTENCIA_A,
  UMBRAL_DERECHO_EVALUACION,
  formatearPorcentaje,
} from '../../dominio/reglas'
import {
  AnilloPorcentaje,
  Aviso,
  AvisoEvaluacion,
  Boton,
  CampoTexto,
  Cargando,
  InsigniaRiesgo,
  ListaFactores,
  Tarjeta,
  cn,
} from '../ui'
import { useSesion } from '../auth/ganchos-sesion'
import { camposDeError, mensajeDeError, useCarga } from '../compartido/ayudas'
import { RUTAS } from '../paginas/rutas'

interface FormaSemana {
  asistencia: string
  entregas: string
  promedioParcial: string
  parcialesReprobados: string
  semanasSinEntregar: string
}

const VACIA: FormaSemana = { asistencia: '', entregas: '', promedioParcial: '', parcialesReprobados: '', semanasSinEntregar: '' }

function VeredictoLogica({ resultado }: { resultado: ResultadoRiesgo }) {
  const { A, P, T, G } = resultado.logica
  const ficha = (letra: string, descripcion: string, valor: boolean) => (
    <li className="flex items-center gap-2 text-sm">
      <span className={cn('grid size-7 shrink-0 place-items-center rounded-lg font-bold', valor ? 'bg-peligro-50 text-peligro-600' : 'bg-exito-50 text-exito-700')}>
        {letra}
      </span>
      <span className="flex-1 text-tinta-600">{descripcion}</span>
      <strong className={valor ? 'text-peligro-700' : 'text-exito-700'}>{valor ? 'Sí' : 'No'}</strong>
    </li>
  )
  return (
    <div className="rounded-xl bg-tinta-50 p-4">
      <p className="font-semibold text-tinta-900">Regla de respaldo: G ≡ (A ∧ P) ∨ T</p>
      <ul className="mt-3 flex flex-col gap-2">
        {ficha('A', `Asistencia menor al ${UMBRAL_ASISTENCIA_A} %`, A)}
        {ficha('P', `${MINIMO_PARCIALES_REPROBADOS_P} o más parciales reprobados`, P)}
        {ficha('T', `${SEMANAS_SIN_ENTREGAR_T} semanas consecutivas sin entregar`, T)}
      </ul>
      <p className="mt-3 border-t border-tinta-200 pt-3 text-sm text-tinta-600">
        G = <strong>{G ? 'verdadera' : 'falsa'}</strong>
        {G ? ' → se genera alerta aunque el porcentaje estuviera en otra banda.' : ' → esta regla no genera alerta por sí sola.'}
      </p>
    </div>
  )
}

/**
 * Simulador de semanas 1 a 6 (05): "Calcular" da la vista previa del Motor IA
 * sin guardar; "Guardar semana" persiste, genera la alerta si corresponde
 * y deja registro en la bitácora. Un campo vacío nunca es un 0 %.
 */
export function Simulador() {
  const { sesion } = useSesion()
  const { id = '' } = useParams()
  const navigate = useNavigate()
  const [semana, setSemana] = useState(1)
  const [forma, setForma] = useState<FormaSemana>(VACIA)
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const [preview, setPreview] = useState<ResultadoRiesgo | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [calculando, setCalculando] = useState(false)
  const [exito, setExito] = useState<string | null>(null)
  const [clavePrevia, setClavePrevia] = useState<string | null>(null)

  const carga = useCarga(async () => {
    if (!sesion) throw new Error('Sin sesión.')
    return casosUso.consultarHistorial(sesion, id)
  }, [id, sesion?.tutor.id])

  const registrosPorSemana = useMemo(() => {
    const mapa = new Map<number, FormaSemana>()
    for (const { registro } of carga.datos?.evolucion ?? []) {
      mapa.set(registro.semana, {
        asistencia: String(registro.asistencia),
        entregas: String(registro.entregas),
        promedioParcial: String(registro.promedioParcial),
        parcialesReprobados: String(registro.parcialesReprobados),
        semanasSinEntregar: String(registro.semanasSinEntregar),
      })
    }
    return mapa
  }, [carga.datos])

  // Patrón recomendado por React: ajustar el estado durante el render cuando
  // cambia la semana (o llega el historial por primera vez), sin efectos.
  const claveActual = carga.datos ? `${id}:${semana}` : null
  if (claveActual && clavePrevia !== claveActual) {
    setClavePrevia(claveActual)
    setForma(registrosPorSemana.get(semana) ?? VACIA)
    setPreview(null)
    setErrores({})
  }

  if (carga.cargando) return <Cargando texto="Preparando el simulador…" />
  if (carga.error)
    return (
      <Tarjeta>
        <p role="alert" className="text-sm font-medium text-peligro-700">{carga.error}</p>
        <Boton className="mt-3" variante="secundario" icono="refresh" onClick={carga.recargar}>Reintentar</Boton>
      </Tarjeta>
    )

  const estudiante = carga.datos!.estudiante

  function cambiar(campo: keyof FormaSemana) {
    return (e: { target: { value: string } }) => {
      setForma((f) => ({ ...f, [campo]: e.target.value }))
      setPreview(null)
      setExito(null)
    }
  }

  function datosNumericos() {
    return {
      semana,
      asistencia: forma.asistencia === '' ? (undefined as unknown as number) : Number(forma.asistencia),
      entregas: forma.entregas === '' ? (undefined as unknown as number) : Number(forma.entregas),
      promedioParcial: forma.promedioParcial === '' ? (undefined as unknown as number) : Number(forma.promedioParcial),
      parcialesReprobados: forma.parcialesReprobados === '' ? (undefined as unknown as number) : Number(forma.parcialesReprobados),
      semanasSinEntregar: forma.semanasSinEntregar === '' ? (undefined as unknown as number) : Number(forma.semanasSinEntregar),
    }
  }

  async function calcular() {
    if (!sesion) return
    setErrores({})
    setErrorGeneral(null)
    setCalculando(true)
    try {
      const resultado = await casosUso.evaluarSemana(sesion, id, datosNumericos())
      setPreview(resultado)
    } catch (err) {
      const campos = camposDeError(err)
      if (Object.keys(campos).length > 0) setErrores(campos)
      else setErrorGeneral(mensajeDeError(err))
    } finally {
      setCalculando(false)
    }
  }

  async function guardar() {
    if (!sesion) return
    setErrores({})
    setErrorGeneral(null)
    setGuardando(true)
    try {
      const { resultado, alerta } = await casosUso.registrarSemana(sesion, id, datosNumericos())
      setPreview(resultado)
      setExito(
        alerta
          ? `Semana ${semana} guardada (${formatearPorcentaje(resultado.porcentaje)}). Se generó una alerta para tu seguimiento; quedó registrada en la bitácora.`
          : `Semana ${semana} guardada (${formatearPorcentaje(resultado.porcentaje)}), sin alerta esta vez.`,
      )
      carga.recargar()
    } catch (err) {
      const campos = camposDeError(err)
      if (Object.keys(campos).length > 0) setErrores(campos)
      else setErrorGeneral(mensajeDeError(err))
    } finally {
      setGuardando(false)
    }
  }

  const campoPorcentaje = (campo: keyof FormaSemana, etiquetaextra?: string) => (
    <div className="flex flex-col gap-1.5">
      <div className="grid grid-cols-[1fr_auto] items-end gap-2">
        <CampoTexto
          regla={REGLAS_REGISTRO_SEMANAL[campo as 'asistencia' | 'entregas' | 'promedioParcial']}
          etiqueta={etiquetaextra}
          value={forma[campo]}
          error={errores[campo]}
          onChange={cambiar(campo)}
        />
      </div>
      <input
        type="range"
        min={0}
        max={100}
        step={1}
        aria-label={`Deslizador de ${REGLAS_REGISTRO_SEMANAL[campo as 'asistencia' | 'entregas' | 'promedioParcial'].etiqueta}`}
        value={forma[campo] === '' ? 0 : Number(forma[campo])}
        disabled={forma[campo] === ''}
        onChange={cambiar(campo)}
        className="h-2 w-full cursor-pointer accent-marca-600 disabled:cursor-not-allowed disabled:opacity-40"
      />
    </div>
  )

  return (
    <div className="animate__animated animate__fadeIn flex flex-col gap-5">
      <nav aria-label="Migas de pan" className="flex items-center gap-1.5 text-sm text-tinta-500">
        <Link to={RUTAS.estudiantes} className="font-medium text-marca-700 hover:underline">Estudiantes</Link>
        <span aria-hidden>/</span>
        <Link to={RUTAS.estudiante(estudiante.id)} className="font-medium text-marca-700 hover:underline">{estudiante.nombre}</Link>
        <span aria-hidden>/</span>
        <span aria-current="page" className="font-semibold text-tinta-900">Simulador</span>
      </nav>

      <div>
        <h1 className="text-2xl sm:text-3xl">Simulador de semanas 1 a 6</h1>
        <p className="mt-1 text-sm text-tinta-500">
          {estudiante.nombre} · {estudiante.matricula}. Escribe los porcentajes de la semana; un campo vacío significa «sin dato», nunca 0 %.
        </p>
      </div>

      <div role="tablist" aria-label="Semana a registrar" className="flex flex-wrap gap-2">
        {Array.from({ length: SEMANA_MAXIMA }, (_, i) => i + 1).map((s) => {
          const guardada = registrosPorSemana.has(s)
          return (
            <button
              key={s}
              type="button"
              role="tab"
              aria-selected={semana === s}
              onClick={() => { setSemana(s); setExito(null) }}
              className={cn(
                'inline-flex h-10 items-center gap-2 rounded-xl border px-4 text-sm font-semibold transition-colors',
                semana === s
                  ? 'border-marca-600 bg-marca-600 text-white shadow-sm'
                  : 'border-tinta-200 bg-white text-tinta-700 hover:border-tinta-300',
              )}
            >
              Semana {s}
              {guardada && <span aria-label="con dato guardado" className={cn('size-2 rounded-full', semana === s ? 'bg-white' : 'bg-exito-500')} />}
            </button>
          )
        })}
      </div>

      {errorGeneral && <Aviso tipo="error" titulo="No se pudo completar" alCerrar={() => setErrorGeneral(null)}>{errorGeneral}</Aviso>}
      {exito && <Aviso tipo="exito" alCerrar={() => setExito(null)}>{exito}</Aviso>}

      <div className="grid gap-4 lg:grid-cols-5">
        <Tarjeta titulo={`Datos de la semana ${semana}`} descripcion="Porcentajes de 0 % a 100 %" className="lg:col-span-3">
          <div className="flex flex-col gap-4">
            <div className="grid gap-4 sm:grid-cols-3">
              {campoPorcentaje('asistencia')}
              {campoPorcentaje('entregas')}
              {campoPorcentaje('promedioParcial')}
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <CampoTexto regla={REGLAS_REGISTRO_SEMANAL.parcialesReprobados} value={forma.parcialesReprobados} error={errores.parcialesReprobados} onChange={cambiar('parcialesReprobados')} />
              <CampoTexto regla={REGLAS_REGISTRO_SEMANAL.semanasSinEntregar} value={forma.semanasSinEntregar} error={errores.semanasSinEntregar} onChange={cambiar('semanasSinEntregar')} />
            </div>
            <div className="flex flex-col-reverse gap-2 border-t border-tinta-100 pt-4 sm:flex-row sm:justify-end">
              <Boton variante="secundario" icono="calculate" cargando={calculando} onClick={calcular}>
                Calcular (vista previa)
              </Boton>
              <Boton icono="save" cargando={guardando} onClick={guardar}>
                Guardar semana {semana}
              </Boton>
            </div>
            <p className="text-xs text-tinta-500">
              «Calcular» solo muestra el resultado del Motor IA sin guardar. «Guardar» persiste la semana, genera la alerta si corresponde y deja constancia en la bitácora.
            </p>
          </div>
        </Tarjeta>

        <div className="flex flex-col gap-4 lg:col-span-2">
          {preview ? (
            <Tarjeta titulo={`Vista previa · Semana ${semana}`} className="animate__animated animate__fadeIn">
              <div className="flex flex-col items-center gap-3">
                <AnilloPorcentaje valor={preview.porcentaje} etiqueta="Cumplimiento" />
                <div className="flex flex-wrap justify-center gap-2">
                  <InsigniaRiesgo nivel={preview.nivel} />
                  {forma.asistencia !== '' && <AvisoEvaluacion asistencia={Number(forma.asistencia)} />}
                </div>
                <p className="text-center text-sm text-tinta-600">
                  {formatearPorcentaje(preview.porcentaje)} ·{' '}
                  {preview.nivel === 'fuera_de_riesgo' && `Fuera de riesgo (${LIMITE_FUERA_DE_RIESGO} % – 100 %).`}
                  {preview.nivel === 'riesgo_medio' && `Riesgo medio (${LIMITE_RIESGO_MEDIO} % – 79 %): se genera alerta.`}
                  {preview.nivel === 'riesgo_alto' && `Riesgo alto (0 % – 59 %): alerta prioritaria.`}
                </p>
                <p className="text-center text-xs text-tinta-500">
                  Derecho a evaluación: {preview.derechoEvaluacion ? `sí, asistencia ≥ ${UMBRAL_DERECHO_EVALUACION} %` : `no, asistencia < ${UMBRAL_DERECHO_EVALUACION} %`}. Es independiente de la banda.
                </p>
              </div>
              <div className="mt-4 border-t border-tinta-100 pt-4">
                <ListaFactores factores={preview.factores} />
              </div>
              <div className="mt-4">
                <VeredictoLogica resultado={preview} />
              </div>
            </Tarjeta>
          ) : (
            <Tarjeta titulo="Vista previa del Motor IA">
              <p className="text-sm text-tinta-500">
                Completa los porcentajes y pulsa «Calcular» para ver el porcentaje global, la banda, el derecho a
                evaluación y los factores que empujan el resultado, sin guardar nada todavía.
              </p>
            </Tarjeta>
          )}

          <Tarjeta titulo="Evolución guardada" sinRelleno>
            <ol className="divide-y divide-tinta-100">
              {Array.from({ length: SEMANA_MAXIMA }, (_, i) => i + 1).map((s) => {
                const fila = (carga.datos?.evolucion ?? []).find((e) => e.registro.semana === s)
                return (
                  <li key={s} className="flex items-center gap-3 px-5 py-2.5 text-sm">
                    <span className="w-20 font-semibold text-tinta-900">Semana {s}</span>
                    {fila ? (
                      <>
                        <span className="flex-1 tabular-nums text-tinta-700">{formatearPorcentaje(fila.resultado.porcentaje)}</span>
                        <InsigniaRiesgo nivel={fila.resultado.nivel} />
                      </>
                    ) : (
                      <span className="flex-1 text-tinta-400">Sin dato</span>
                    )}
                  </li>
                )
              })}
            </ol>
            <div className="px-5 py-3">
              <Boton variante="fantasma" tamano="sm" icono="arrow_back" onClick={() => navigate(RUTAS.estudiante(estudiante.id))}>
                Volver al detalle
              </Boton>
            </div>
          </Tarjeta>
        </div>
      </div>
    </div>
  )
}
