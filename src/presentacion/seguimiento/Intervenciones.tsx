import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { casosUso } from '../../infraestructura/contenedor'
import { ETIQUETA_ESTADO_INTERVENCION, type EstadoIntervencion, type Intervencion } from '../../dominio/entidades'
import { ESTADOS_INTERVENCION, REGLAS_INTERVENCION } from '../../dominio/reglas-campos'
import {
  AreaTexto,
  Aviso,
  Boton,
  CampoTexto,
  Cargando,
  EstadoError,
  EstadoVacio,
  Modal,
  Selector,
  Tarjeta,
} from '../ui'
import { useSesion } from '../auth/ganchos-sesion'
import { camposDeError, formatearFecha, hoyParaInput, mensajeDeError, useCarga } from '../compartido/ayudas'
import { RUTAS } from '../paginas/rutas'

const ORDEN_ESTADOS: EstadoIntervencion[] = ['pendiente', 'en_seguimiento', 'cerrada']

export function ListaIntervenciones() {
  const { sesion } = useSesion()
  const [estado, setEstado] = useState('')
  const [busqueda, setBusqueda] = useState('')

  const carga = useCarga(async () => {
    if (!sesion) throw new Error('Sin sesión.')
    const [intervenciones, resumenes] = await Promise.all([
      casosUso.listarIntervenciones(sesion),
      casosUso.listarMisEstudiantes(sesion),
    ])
    return { intervenciones, nombres: new Map(resumenes.map((r) => [r.estudiante.id, r.estudiante.nombre])) }
  }, [sesion?.tutor.id])

  const filtradas = useMemo(() => {
    const texto = busqueda.trim().toLowerCase()
    return (carga.datos?.intervenciones ?? []).filter(
      (i) =>
        (!estado || i.estado === estado) &&
        (!texto || `${i.tipo} ${i.nota} ${carga.datos?.nombres.get(i.estudianteId) ?? ''}`.toLowerCase().includes(texto)),
    )
  }, [carga.datos, estado, busqueda])

  return (
    <div className="animate__animated animate__fadeIn flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl">Intervenciones</h1>
          <p className="mt-1 text-sm text-tinta-500">
            Lo que tú decidiste hacer: el sistema solo lo registra, nunca sugiere una baja.
          </p>
        </div>
        <Link to={RUTAS.nuevaIntervencion}>
          <Boton icono="add">Nueva intervención</Boton>
        </Link>
      </div>

      <Tarjeta sinRelleno className="p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="buscar-intervenciones" className="text-sm font-semibold text-tinta-700">Buscar</label>
            <input
              id="buscar-intervenciones"
              type="search"
              placeholder="Tipo, nota o estudiante…"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              className="h-10 w-full rounded-xl border border-tinta-200 bg-white px-4 text-sm text-tinta-900 placeholder:text-tinta-400 focus:border-marca-500 focus:ring-4 focus:ring-marca-100 focus:outline-none"
            />
          </div>
          <Selector
            etiqueta="Estado"
            marcador="Todos"
            value={estado}
            opciones={ORDEN_ESTADOS.map((e) => ({ valor: e, texto: ETIQUETA_ESTADO_INTERVENCION[e] }))}
            onChange={(e) => setEstado(e.target.value)}
          />
        </div>
      </Tarjeta>

      {carga.cargando ? (
        <Cargando texto="Cargando intervenciones…" />
      ) : carga.error ? (
        <EstadoError descripcion={carga.error} alReintentar={carga.recargar} />
      ) : filtradas.length === 0 ? (
        <EstadoVacio
          icono="edit_note"
          titulo="Sin intervenciones con estos criterios"
          descripcion="Registra la primera conversación o acción de seguimiento con el botón de arriba."
          accion={<Link to={RUTAS.nuevaIntervencion}><Boton icono="add">Nueva intervención</Boton></Link>}
        />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {filtradas.map((i: Intervencion) => (
            <li key={i.id}>
              <Tarjeta className="h-full">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-tinta-900">{i.tipo}</span>
                  <span className="inline-flex h-6 items-center rounded-full bg-tinta-50 px-2.5 text-xs font-semibold text-tinta-600">
                    {ETIQUETA_ESTADO_INTERVENCION[i.estado]}
                  </span>
                  <span className="ml-auto text-xs text-tinta-500">{formatearFecha(i.fecha)}</span>
                </div>
                <p className="mt-1 text-sm font-medium text-marca-700">
                  {carga.datos?.nombres.get(i.estudianteId) ?? 'Estudiante'}
                </p>
                <p className="mt-2 line-clamp-3 text-sm text-tinta-600">{i.nota}</p>
                <Link to={RUTAS.editarIntervencion(i.id)} className="mt-3 inline-block">
                  <Boton tamano="sm" variante="secundario" icono="edit">Editar / cerrar seguimiento</Boton>
                </Link>
              </Tarjeta>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

interface Forma {
  estudianteId: string
  alertaId: string
  tipo: string
  nota: string
  fecha: string
  estado: string
}

const VACIA = (): Forma => ({
  estudianteId: '',
  alertaId: '',
  tipo: '',
  nota: '',
  fecha: hoyParaInput(),
  estado: 'Pendiente',
})

/** Crear / editar intervención (05). Ruta de edición: /intervenciones/:id/editar. */
export function IntervencionFormulario({ modo }: { modo: 'crear' | 'editar' }) {
  const { sesion } = useSesion()
  const { id } = useParams()
  const [params] = useSearchParams()

  const carga = useCarga(async () => {
    if (!sesion) throw new Error('Sin sesión.')
    const [resumenes, alertas] = await Promise.all([
      casosUso.listarMisEstudiantes(sesion),
      casosUso.listarAlertas(sesion),
    ])
    const existente = modo === 'editar' && id ? await casosUso.obtenerIntervencion(sesion, id) : null
    return { resumenes, alertas, existente }
  }, [modo, id, sesion?.tutor.id])

  if (carga.cargando) return <Cargando texto="Cargando el formulario…" />
  if (carga.error) return <EstadoError descripcion={carga.error} alReintentar={carga.recargar} />

  const { resumenes, alertas, existente } = carga.datos!
  const inicial: Forma = existente
    ? {
        estudianteId: existente.estudianteId,
        alertaId: existente.alertaId,
        tipo: existente.tipo,
        nota: existente.nota,
        fecha: existente.fecha.slice(0, 10),
        estado: ETIQUETA_ESTADO_INTERVENCION[existente.estado],
      }
    : modo === 'crear'
      ? { ...VACIA(), estudianteId: params.get('estudianteId') ?? '', alertaId: params.get('alertaId') ?? '' }
      : VACIA()

  return (
    <FormularioIntervencionInterno
      key={existente?.id ?? 'nueva'}
      modo={modo}
      inicial={inicial}
      resumenes={resumenes}
      alertas={alertas}
    />
  )
}

function FormularioIntervencionInterno({
  modo,
  inicial,
  resumenes,
  alertas,
}: {
  modo: 'crear' | 'editar'
  inicial: Forma
  resumenes: Awaited<ReturnType<typeof casosUso.listarMisEstudiantes>>
  alertas: Awaited<ReturnType<typeof casosUso.listarAlertas>>
}) {
  const { sesion } = useSesion()
  const { id } = useParams()
  const navigate = useNavigate()
  const [forma, setForma] = useState<Forma>(inicial)
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [confirmarCierre, setConfirmarCierre] = useState(false)

  const alertasDelEstudiante = useMemo(
    () => alertas.filter((a) => a.estudianteId === forma.estudianteId),
    [alertas, forma.estudianteId],
  )

  function cambiar(campo: keyof Forma) {
    return (e: { target: { value: string } }) => {
      setForma((f) => ({ ...f, [campo]: e.target.value, ...(campo === 'estudianteId' ? { alertaId: '' } : {}) }))
    }
  }

  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (!sesion) return
    if (forma.estado === 'Cerrada' && modo === 'crear' && !confirmarCierre) {
      setConfirmarCierre(true)
      return
    }
    setErrores({})
    setErrorGeneral(null)
    setGuardando(true)
    try {
      if (modo === 'editar' && id) {
        await casosUso.actualizarIntervencion(sesion, id, forma)
      } else {
        if (!forma.estudianteId) {
          setErrores({ estudianteId: 'Este campo es obligatorio.' })
          return
        }
        await casosUso.registrarIntervencionEstudiante(sesion, forma.estudianteId, {
          tipo: forma.tipo,
          nota: forma.nota,
          fecha: forma.fecha,
          estado: forma.estado,
          alertaId: forma.alertaId || undefined,
        })
      }
      navigate(RUTAS.intervenciones, { state: { aviso: 'Intervención guardada. Quedó registrada en la bitácora de trazabilidad.' } })
    } catch (err) {
      const campos = camposDeError(err)
      if (Object.keys(campos).length > 0) setErrores(campos)
      else setErrorGeneral(mensajeDeError(err))
    } finally {
      setGuardando(false)
    }
  }

  return (
    <div className="animate__animated animate__fadeIn mx-auto flex max-w-2xl flex-col gap-5">
      <div>
        <h1 className="text-2xl sm:text-3xl">{modo === 'crear' ? 'Nueva intervención' : 'Editar intervención'}</h1>
        <p className="mt-1 text-sm text-tinta-500">
          La decisión es tuya: el sistema solo registra lo que hiciste y lo deja en la bitácora.
        </p>
      </div>

      {errorGeneral && (
        <Aviso tipo="error" titulo="No se pudo guardar" alCerrar={() => setErrorGeneral(null)}>{errorGeneral}</Aviso>
      )}

      <Tarjeta>
        <form onSubmit={enviar} noValidate className="flex flex-col gap-4">
          <Selector
            etiqueta="Estudiante"
            required
            marcador="Selecciona un estudiante"
            opciones={resumenes.map((r) => ({ valor: r.estudiante.id, texto: `${r.estudiante.nombre} · ${r.estudiante.grupo}` }))}
            value={forma.estudianteId}
            error={errores.estudianteId}
            disabled={modo === 'editar'}
            ayuda={modo === 'editar' ? 'El estudiante de una intervención guardada no se cambia.' : 'Solo tus estudiantes asignados.'}
            onChange={cambiar('estudianteId')}
          />
          <Selector
            etiqueta="Alerta relacionada (opcional)"
            marcador="Sin alerta relacionada"
            opciones={alertasDelEstudiante.map((a) => ({
              valor: a.id,
              texto: `Semana ${a.semana} · ${a.porcentaje.toLocaleString('es-MX')} % · ${ETIQUETA_ESTADO_INTERVENCION[i_estado(a)]}`,
            }))}
            value={forma.alertaId}
            error={errores.alertaId}
            disabled={modo === 'editar' || !forma.estudianteId}
            onChange={cambiar('alertaId')}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Selector regla={REGLAS_INTERVENCION.tipo} value={forma.tipo} error={errores.tipo} onChange={cambiar('tipo')} />
            <CampoTexto regla={REGLAS_INTERVENCION.fecha} type="date" value={forma.fecha} error={errores.fecha} max={hoyParaInput()} onChange={cambiar('fecha')} />
          </div>
          <AreaTexto regla={REGLAS_INTERVENCION.nota} value={forma.nota} error={errores.nota} placeholder="Ej. Platicamos sobre las entregas de esta semana y acordamos revisar el avance el viernes…" onChange={cambiar('nota')} />
          <Selector regla={REGLAS_INTERVENCION.estado} opciones={[...ESTADOS_INTERVENCION]} value={forma.estado} error={errores.estado} onChange={cambiar('estado')} />

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Boton type="button" variante="secundario" onClick={() => navigate(RUTAS.intervenciones)}>Cancelar</Boton>
            <Boton type="submit" icono="save" cargando={guardando}>
              {forma.estado === 'Cerrada' ? 'Cerrar y guardar' : 'Guardar intervención'}
            </Boton>
          </div>
        </form>
      </Tarjeta>

      <Modal
        abierto={confirmarCierre}
        alCerrar={() => setConfirmarCierre(false)}
        titulo="Cerrar esta intervención"
        descripcion="El seguimiento pasará a estado «Cerrada»."
        pie={
          <>
            <Boton variante="secundario" onClick={() => setConfirmarCierre(false)}>Seguir abierto</Boton>
            <Boton icono="task_alt" cargando={guardando} onClick={(e) => { setConfirmarCierre(false); void enviar(e as unknown as FormEvent) }}>
              Sí, cerrar al guardar
            </Boton>
          </>
        }
      >
        <p className="pb-3 text-sm text-tinta-600">La intervención se conserva en el historial; solo cambia su estado.</p>
      </Modal>
    </div>
  )
}

function i_estado(a: { estado: string }): EstadoIntervencion {
  return a.estado === 'atendida' ? 'cerrada' : a.estado === 'en_seguimiento' ? 'en_seguimiento' : 'pendiente'
}
