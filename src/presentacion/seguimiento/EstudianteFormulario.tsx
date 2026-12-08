import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { casosUso } from '../../infraestructura/contenedor'
import type { Estudiante, Tutor } from '../../dominio/entidades'
import { REGLAS_ESTUDIANTE } from '../../dominio/reglas-campos'
import { Aviso, Boton, CampoTexto, Cargando, EstadoError, Modal, Selector, Tarjeta } from '../ui'
import { usePermisos, useSesion } from '../auth/ganchos-sesion'
import { camposDeError, mensajeDeError, useCarga } from '../compartido/ayudas'
import { RUTAS } from '../paginas/rutas'

interface Forma {
  nombres: string
  apellidos: string
  matricula: string
  correo: string
  cuatrimestre: string
  grupo: string
  tutorId: string
}

const VACIA: Forma = { nombres: '', apellidos: '', matricula: '', correo: '', cuatrimestre: '', grupo: '', tutorId: '' }

function formaDesdeEstudiante(e: Estudiante): Forma {
  const nombres = e.apellidos && e.nombre.toLowerCase().endsWith(e.apellidos.toLowerCase())
    ? e.nombre.slice(0, -e.apellidos.length).trim()
    : e.nombre
  return {
    nombres,
    apellidos: e.apellidos,
    matricula: e.matricula,
    correo: e.correo,
    cuatrimestre: String(e.cuatrimestre),
    grupo: e.grupo,
    tutorId: e.tutorId,
  }
}

/**
 * Formulario único de crear / editar estudiante (05). Las reglas salen de
 * REGLAS_ESTUDIANTE; la unicidad y los permisos los valida el caso de uso.
 * Un tutor solo se asigna a sí mismo (campo bloqueado); la coordinación elige tutor.
 * La carga inicial vive en el contenedor; el formulario interior nace ya con sus datos.
 */
export function EstudianteFormulario({ modo }: { modo: 'crear' | 'editar' }) {
  const { sesion } = useSesion()
  const { esTutor } = usePermisos()
  const { id } = useParams()

  const cargaTutores = useCarga<Tutor[]>(
    async () => (esTutor || !sesion ? [] : casosUso.listarTutores(sesion)),
    [esTutor, sesion?.tutor.id],
  )
  const cargaEstudiante = useCarga(
    async () => {
      if (modo === 'crear' || !sesion || !id) return null
      const historial = await casosUso.consultarHistorial(sesion, id)
      return historial.estudiante
    },
    [modo, id, sesion?.tutor.id],
  )

  if (modo === 'editar' && cargaEstudiante.cargando) return <Cargando texto="Cargando estudiante…" />
  if (modo === 'editar' && cargaEstudiante.error)
    return <EstadoError descripcion={cargaEstudiante.error} alReintentar={cargaEstudiante.recargar} />
  if (modo === 'editar' && !cargaEstudiante.datos) return <Cargando texto="Cargando estudiante…" />

  const inicial = modo === 'editar' ? formaDesdeEstudiante(cargaEstudiante.datos!) : VACIA
  const tutoresActivos = (cargaTutores.datos ?? []).filter((t) => t.activo && t.rol === 'tutor')

  return (
    <FormularioEstudiante
      key={modo === 'editar' ? cargaEstudiante.datos!.id : 'nuevo'}
      modo={modo}
      inicial={inicial}
      tutoresActivos={tutoresActivos}
      cargandoTutores={cargaTutores.cargando}
    />
  )
}

function FormularioEstudiante({
  modo,
  inicial,
  tutoresActivos,
  cargandoTutores,
}: {
  modo: 'crear' | 'editar'
  inicial: Forma
  tutoresActivos: Tutor[]
  cargandoTutores: boolean
}) {
  const { sesion } = useSesion()
  const { esTutor } = usePermisos()
  const { id } = useParams()
  const navigate = useNavigate()
  const [forma, setForma] = useState<Forma>(inicial)
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [sucio, setSucio] = useState(false)
  const [confirmarSalida, setConfirmarSalida] = useState(false)

  function cambiar(campo: keyof Forma) {
    return (e: { target: { value: string } }) => {
      setForma((f) => ({ ...f, [campo]: e.target.value }))
      setSucio(true)
    }
  }

  function intentarCancelar() {
    if (sucio) setConfirmarSalida(true)
    else navigate(RUTAS.estudiantes)
  }

  async function alEnviar(e: FormEvent) {
    e.preventDefault()
    if (!sesion) return
    setErrores({})
    setErrorGeneral(null)
    setGuardando(true)
    try {
      // El tutor se autoasigna: aunque alguien manipule el campo, el caso de uso lo verifica.
      const datos = { ...forma, tutorId: esTutor ? sesion.tutor.id : forma.tutorId }
      if (modo === 'crear') {
        const creado = await casosUso.crearEstudiante(sesion, datos)
        navigate(RUTAS.estudiante(creado.id), { state: { aviso: 'Estudiante agregado a tu grupo. Queda en estado «Sin registros» hasta capturar su primera semana.' } })
      } else if (id) {
        await casosUso.actualizarEstudiante(sesion, id, datos)
        navigate(RUTAS.estudiante(id), { state: { aviso: 'Datos actualizados correctamente.' } })
      }
    } catch (err) {
      const campos = camposDeError(err)
      if (Object.keys(campos).length > 0) setErrores(campos)
      else setErrorGeneral(mensajeDeError(err))
    } finally {
      setGuardando(false)
    }
  }

  const opcionesCuatrimestre = [
    { valor: '1', texto: '1.º' },
    { valor: '2', texto: '2.º' },
    { valor: '3', texto: '3.º' },
  ]

  return (
    <div className="animate__animated animate__fadeIn mx-auto flex max-w-2xl flex-col gap-5">
      <div>
        <h1 className="text-2xl sm:text-3xl">{modo === 'crear' ? 'Agregar estudiante' : 'Editar estudiante'}</h1>
        <p className="mt-1 text-sm text-tinta-500">
          {modo === 'crear'
            ? 'Al guardar, el estudiante aparece en estado «Sin registros» hasta capturar su primera semana.'
            : 'El número de control no se puede cambiar.'}
        </p>
      </div>

      {errorGeneral && (
        <Aviso tipo="error" titulo="No se pudo guardar" alCerrar={() => setErrorGeneral(null)}>{errorGeneral}</Aviso>
      )}

      <Tarjeta>
        <form onSubmit={alEnviar} noValidate className="flex flex-col gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <CampoTexto regla={REGLAS_ESTUDIANTE.nombres} value={forma.nombres} error={errores.nombres} autoComplete="given-name" onChange={cambiar('nombres')} />
            <CampoTexto regla={REGLAS_ESTUDIANTE.apellidos} value={forma.apellidos} error={errores.apellidos} autoComplete="family-name" onChange={cambiar('apellidos')} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <CampoTexto
              regla={REGLAS_ESTUDIANTE.matricula}
              value={forma.matricula}
              error={errores.matricula}
              disabled={modo === 'editar'}
              ayuda={modo === 'editar' ? 'Número de control: no se puede cambiar.' : 'Solo dígitos, debe ser único.'}
              inputMode="numeric"
              onChange={cambiar('matricula')}
            />
            <CampoTexto
              regla={REGLAS_ESTUDIANTE.correo}
              type="email"
              icono="mail"
              value={forma.correo}
              error={errores.correo}
              ayuda="Debe ser único."
              onChange={cambiar('correo')}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Selector regla={REGLAS_ESTUDIANTE.cuatrimestre} opciones={opcionesCuatrimestre} value={forma.cuatrimestre} error={errores.cuatrimestre} onChange={cambiar('cuatrimestre')} />
            <CampoTexto regla={REGLAS_ESTUDIANTE.grupo} value={forma.grupo} error={errores.grupo} placeholder="Ej. GTI171" onChange={cambiar('grupo')} />
          </div>

          {esTutor ? (
            <CampoTexto
              etiqueta="Tutor asignado"
              required
              icono="person"
              value={sesion?.tutor.nombre ?? ''}
              disabled
              ayuda="Como tutor, siempre te asignas a ti mismo y a tu grupo."
              error={errores.tutorId}
            />
          ) : (
            <Selector
              regla={REGLAS_ESTUDIANTE.tutorId}
              opciones={tutoresActivos.map((t) => ({ valor: t.id, texto: `${t.nombre} · ${t.correo}` }))}
              value={forma.tutorId}
              error={errores.tutorId}
              ayuda={cargandoTutores ? 'Cargando tutores…' : 'Elige el tutor responsable de este estudiante.'}
              onChange={cambiar('tutorId')}
            />
          )}

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <Boton type="button" variante="secundario" onClick={intentarCancelar}>Cancelar</Boton>
            <Boton type="submit" icono={modo === 'crear' ? 'person_add' : 'save'} cargando={guardando}>
              {modo === 'crear' ? 'Agregar estudiante' : 'Guardar cambios'}
            </Boton>
          </div>
        </form>
      </Tarjeta>

      <p className="text-xs text-tinta-500">
        No se piden datos de procedencia ni distancia al campus: no influyen en el acompañamiento y pueden sesgar la valoración.
      </p>

      <Modal
        abierto={confirmarSalida}
        alCerrar={() => setConfirmarSalida(false)}
        titulo="Salir sin guardar"
        descripcion="Tienes cambios sin guardar en este formulario."
        pie={
          <>
            <Boton variante="secundario" onClick={() => setConfirmarSalida(false)}>Seguir editando</Boton>
            <Boton variante="peligro" icono="logout" onClick={() => navigate(RUTAS.estudiantes)}>Salir sin guardar</Boton>
          </>
        }
      >
        <p className="pb-3 text-sm text-tinta-600">Si sales ahora, se perderán los datos que escribiste.</p>
        <Link to={RUTAS.estudiantes} className="sr-only">Volver a la lista</Link>
      </Modal>
    </div>
  )
}
