import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { casosUso } from '../../infraestructura/contenedor'
import type { ResumenEstudiante } from '../../aplicacion/casos-uso'
import { ETIQUETA_NIVEL, formatearPorcentaje, type NivelRiesgo } from '../../dominio/reglas'
import {
  Aviso,
  AvisoEvaluacion,
  Boton,
  Cargando,
  EstadoError,
  EstadoVacio,
  Icono,
  InsigniaRiesgo,
  Modal,
  Selector,
  Tarjeta,
  cn,
} from '../ui'
import { usePermisos, useSesion } from '../auth/ganchos-sesion'
import { mensajeDeError, useCarga } from '../compartido/ayudas'
import { RUTAS } from '../paginas/rutas'

const POR_PAGINA = 6
const ORDENES = [
  { valor: 'nombre', texto: 'Nombre (A–Z)' },
  { valor: 'porcentaje', texto: 'Menor porcentaje primero' },
  { valor: 'cuatrimestre', texto: 'Cuatrimestre' },
] as const

/** Lista de estudiantes (05): búsqueda, filtros, orden, paginación; tabla en escritorio y tarjetas en móvil. */
export function ListaEstudiantes() {
  const { sesion } = useSesion()
  const { puede, esTutor } = usePermisos()
  const [busqueda, setBusqueda] = useState('')
  const [cuatrimestre, setCuatrimestre] = useState('')
  const [banda, setBanda] = useState('')
  const [orden, setOrden] = useState<string>('nombre')
  const [pagina, setPagina] = useState(1)
  const [aDesactivar, setADesactivar] = useState<ResumenEstudiante | null>(null)
  const [aviso, setAviso] = useState<string | null>(null)
  const [errorAccion, setErrorAccion] = useState<string | null>(null)
  const [procesando, setProcesando] = useState(false)

  const carga = useCarga(
    async () => {
      if (!sesion) throw new Error('Sin sesión.')
      return casosUso.listarMisEstudiantes(sesion)
    },
    [sesion?.tutor.id],
  )

  const filtrados = useMemo(() => {
    const base = carga.datos ?? []
    const texto = busqueda.trim().toLowerCase()
    let filas = base.filter(
      (r) =>
        (!texto ||
          `${r.estudiante.nombre} ${r.estudiante.matricula} ${r.estudiante.grupo} ${r.estudiante.correo}`
            .toLowerCase()
            .includes(texto)) &&
        (!cuatrimestre || r.estudiante.cuatrimestre === Number(cuatrimestre)) &&
        (!banda || r.resultado?.nivel === banda),
    )
    filas = [...filas].sort((a, b) => {
      if (orden === 'porcentaje')
        return (a.resultado?.porcentaje ?? 101) - (b.resultado?.porcentaje ?? 101)
      if (orden === 'cuatrimestre') return a.estudiante.cuatrimestre - b.estudiante.cuatrimestre || a.estudiante.nombre.localeCompare(b.estudiante.nombre, 'es')
      return a.estudiante.nombre.localeCompare(b.estudiante.nombre, 'es')
    })
    return filas
  }, [carga.datos, busqueda, cuatrimestre, banda, orden])

  const paginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA))
  const paginaSegura = Math.min(pagina, paginas)
  const visibles = filtrados.slice((paginaSegura - 1) * POR_PAGINA, paginaSegura * POR_PAGINA)

  async function confirmarDesactivar() {
    if (!sesion || !aDesactivar) return
    setProcesando(true)
    setErrorAccion(null)
    try {
      const desactivado = await casosUso.desactivarEstudiante(sesion, aDesactivar.estudiante.id)
      setADesactivar(null)
      setAviso(`${desactivado.nombre} salió de la lista. Su historial se conserva en la bitácora.`)
      carga.recargar()
    } catch (err) {
      setErrorAccion(mensajeDeError(err))
      setADesactivar(null)
    } finally {
      setProcesando(false)
    }
  }

  function accionesFila(r: ResumenEstudiante) {
    const tutorId = r.estudiante.tutorId
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        <Link to={RUTAS.estudiante(r.estudiante.id)}>
          <Boton tamano="sm" variante="secundario" icono="visibility">Ver</Boton>
        </Link>
        {puede('simulador.usar', tutorId) && (
          <Link to={RUTAS.simuladorEstudiante(r.estudiante.id)}>
            <Boton tamano="sm" variante="fantasma" icono="calculate">Simulador</Boton>
          </Link>
        )}
        {puede('estudiantes.editar', tutorId) && (
          <Link to={RUTAS.editarEstudiante(r.estudiante.id)}>
            <Boton tamano="sm" variante="fantasma" icono="edit">Editar</Boton>
          </Link>
        )}
        {puede('estudiantes.desactivar', tutorId) && (
          <Boton tamano="sm" variante="fantasma" icono="person_remove" onClick={() => setADesactivar(r)}>
            Desactivar
          </Boton>
        )}
      </div>
    )
  }

  const celdaRiesgo = (r: ResumenEstudiante) => {
    if (!esTutor) return <span className="text-sm text-tinta-400">—</span>
    if (!r.resultado)
      return (
        <span className="inline-flex h-6 items-center gap-1 whitespace-nowrap rounded-full border border-tinta-200 bg-tinta-50 px-2.5 text-xs font-semibold text-tinta-600">
          <Icono nombre="hourglass_empty" className="text-sm" /> Sin registros
        </span>
      )
    return (
      <span className="flex flex-wrap items-center gap-1.5">
        <span className="text-sm font-bold text-tinta-900 tabular-nums">{formatearPorcentaje(r.resultado.porcentaje)}</span>
        <InsigniaRiesgo nivel={r.resultado.nivel} />
        {r.ultimoRegistro && <AvisoEvaluacion asistencia={r.ultimoRegistro.asistencia} />}
      </span>
    )
  }

  return (
    <div className="animate__animated animate__fadeIn flex flex-col gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl">Estudiantes</h1>
          <p className="mt-1 text-sm text-tinta-500">
            {esTutor
              ? 'Tus estudiantes asignados, con su porcentaje de la última semana registrada.'
              : 'Todos los estudiantes registrados, sin porcentajes ni bandas. Esa información la consulta cada tutor.'}
          </p>
        </div>
        {puede('estudiantes.agregar') && (
          <Link to={RUTAS.nuevoEstudiante}>
            <Boton icono="person_add">Agregar estudiante</Boton>
          </Link>
        )}
      </div>

      {aviso && <Aviso tipo="exito" alCerrar={() => setAviso(null)}>{aviso}</Aviso>}
      {errorAccion && <Aviso tipo="error" titulo="No se pudo completar la acción" alCerrar={() => setErrorAccion(null)}>{errorAccion}</Aviso>}

      <Tarjeta sinRelleno className="p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex flex-col gap-1.5">
            <label htmlFor="buscar-estudiantes" className="text-sm font-semibold text-tinta-700">Buscar</label>
            <input
              id="buscar-estudiantes"
              type="search"
              placeholder="Nombre, matrícula o grupo…"
              value={busqueda}
              onChange={(e) => { setBusqueda(e.target.value); setPagina(1) }}
              className="h-10 w-full rounded-xl border border-tinta-200 bg-white px-4 text-sm text-tinta-900 placeholder:text-tinta-400 focus:border-marca-500 focus:ring-4 focus:ring-marca-100 focus:outline-none"
            />
          </div>
          <Selector
            etiqueta="Cuatrimestre"
            marcador="Todos"
            value={cuatrimestre}
            opciones={[
              { valor: '1', texto: '1.º' },
              { valor: '2', texto: '2.º' },
              { valor: '3', texto: '3.º' },
            ]}
            onChange={(e) => { setCuatrimestre(e.target.value); setPagina(1) }}
          />
          {esTutor && (
            <Selector
              etiqueta="Banda de riesgo"
              marcador="Todas"
              value={banda}
              opciones={(['fuera_de_riesgo', 'riesgo_medio', 'riesgo_alto'] as NivelRiesgo[]).map((n) => ({
                valor: n,
                texto: ETIQUETA_NIVEL[n],
              }))}
              onChange={(e) => { setBanda(e.target.value); setPagina(1) }}
            />
          )}
          <Selector
            etiqueta="Ordenar por"
            opciones={[...ORDENES].filter((o) => esTutor || o.valor !== 'porcentaje')}
            value={orden}
            onChange={(e) => { setOrden(e.target.value); setPagina(1) }}
          />
        </div>
      </Tarjeta>

      {carga.cargando ? (
        <Cargando texto="Cargando estudiantes…" />
      ) : carga.error ? (
        <EstadoError descripcion={carga.error} alReintentar={carga.recargar} />
      ) : filtrados.length === 0 ? (
        <EstadoVacio
          icono="groups"
          titulo="Sin estudiantes con estos criterios"
          descripcion={
            (carga.datos?.length ?? 0) === 0
              ? 'Todavía no hay estudiantes en esta lista. Agrega el primero con el botón de arriba.'
              : 'Prueba con otra búsqueda o quita algún filtro.'
          }
          accion={
            puede('estudiantes.agregar') ? (
              <Link to={RUTAS.nuevoEstudiante}><Boton icono="person_add">Agregar estudiante</Boton></Link>
            ) : undefined
          }
        />
      ) : (
        <>
          {/* Escritorio: tabla */}
          <div className="hidden overflow-hidden rounded-2xl border border-tinta-200 bg-white shadow-tarjeta md:block">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-tinta-100 bg-tinta-50 text-xs text-tinta-500 uppercase">
                  <th className="px-5 py-3 font-semibold">Estudiante</th>
                  <th className="px-5 py-3 font-semibold">Cuatrimestre · Grupo</th>
                  {esTutor && <th className="px-5 py-3 font-semibold">Última semana</th>}
                  <th className="px-5 py-3 text-right font-semibold">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-tinta-100">
                {visibles.map((r) => (
                  <tr key={r.estudiante.id} className="hover:bg-tinta-50">
                    <td className="px-5 py-3">
                      <p className="font-semibold text-tinta-900">{r.estudiante.nombre}</p>
                      <p className="text-xs text-tinta-500">{r.estudiante.matricula} · {r.estudiante.correo}</p>
                    </td>
                    <td className="px-5 py-3 text-tinta-600">{r.estudiante.cuatrimestre}.º · {r.estudiante.grupo}</td>
                    {esTutor && <td className="px-5 py-3">{celdaRiesgo(r)}</td>}
                    <td className="px-5 py-3"><div className="flex justify-end">{accionesFila(r)}</div></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Móvil: tarjetas (nunca tabla, 05) */}
          <ul className="flex flex-col gap-3 md:hidden">
            {visibles.map((r) => (
              <li key={r.estudiante.id}>
                <Tarjeta>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-semibold text-tinta-900">{r.estudiante.nombre}</p>
                      <p className="text-xs text-tinta-500">{r.estudiante.matricula} · {r.estudiante.cuatrimestre}.º · {r.estudiante.grupo}</p>
                    </div>
                    {celdaRiesgo(r)}
                  </div>
                  <div className="mt-3">{accionesFila(r)}</div>
                </Tarjeta>
              </li>
            ))}
          </ul>

          {paginas > 1 && (
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-tinta-500 tabular-nums">Página {paginaSegura} de {paginas} · {filtrados.length} estudiantes</p>
              <div className="flex gap-2">
                <Boton tamano="sm" variante="secundario" icono="chevron_left" disabled={paginaSegura <= 1} onClick={() => setPagina(paginaSegura - 1)}>Anterior</Boton>
                <Boton tamano="sm" variante="secundario" disabled={paginaSegura >= paginas} onClick={() => setPagina(paginaSegura + 1)}>
                  Siguiente<Icono nombre="chevron_right" />
                </Boton>
              </div>
            </div>
          )}
        </>
      )}

      <Modal
        abierto={aDesactivar !== null}
        alCerrar={() => setADesactivar(null)}
        titulo="Desactivar estudiante"
        descripcion="Esto no es una baja académica: solo retira al estudiante de la lista. Su historial queda guardado para la bitácora."
        pie={
          <>
            <Boton variante="secundario" onClick={() => setADesactivar(null)}>Cancelar</Boton>
            <Boton variante="peligro" icono="person_remove" cargando={procesando} onClick={confirmarDesactivar}>
              Sí, desactivar
            </Boton>
          </>
        }
      >
        <p className="pb-3 text-sm text-tinta-600">
          {aDesactivar && (
            <>¿Desactivar a <strong className="text-tinta-900">{aDesactivar.estudiante.nombre}</strong> ({aDesactivar.estudiante.matricula})?</>
          )}
        </p>
      </Modal>

      <span className={cn('sr-only')}>{filtrados.length} estudiantes en la lista</span>
    </div>
  )
}
