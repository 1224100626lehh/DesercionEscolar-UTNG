import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { casosUso } from '../../infraestructura/contenedor'
import type { Tutor } from '../../dominio/entidades'
import { REGLAS_TUTOR } from '../../dominio/reglas-campos'
import {
  Aviso,
  Boton,
  CampoTexto,
  Cargando,
  EstadoError,
  EstadoVacio,
  Modal,
  Tarjeta,
} from '../ui'
import { useSesion } from '../auth/ganchos-sesion'
import { camposDeError, mensajeDeError, useCarga } from '../compartido/ayudas'
import { RUTAS } from '../paginas/rutas'

interface FormaTutor {
  nombre: string
  correo: string
  contrasena: string
}

/** Tutores y asignaciones (coordinación): crear, desactivar/reactivar. La asignación se cambia editando al estudiante. */
export function Tutores() {
  const { sesion } = useSesion()
  const [forma, setForma] = useState<FormaTutor>({ nombre: '', correo: '', contrasena: '' })
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)
  const [aAlternar, setAAlternar] = useState<Tutor | null>(null)
  const [procesando, setProcesando] = useState(false)

  const carga = useCarga(async () => {
    if (!sesion) throw new Error('Sin sesión.')
    const [tutores, resumenes] = await Promise.all([
      casosUso.listarTutores(sesion),
      casosUso.listarMisEstudiantes(sesion),
    ])
    const conteo = new Map<string, number>()
    for (const r of resumenes) conteo.set(r.estudiante.tutorId, (conteo.get(r.estudiante.tutorId) ?? 0) + 1)
    return { tutores, conteo }
  }, [sesion?.tutor.id])

  async function crear(e: FormEvent) {
    e.preventDefault()
    if (!sesion) return
    setErrores({})
    setErrorGeneral(null)
    setGuardando(true)
    try {
      const nuevo = await casosUso.crearTutor(sesion, forma)
      setForma({ nombre: '', correo: '', contrasena: '' })
      setAviso(`Tutor ${nuevo.nombre} creado. Ya puede iniciar sesión con la contraseña que definiste.`)
      carga.recargar()
    } catch (err) {
      const campos = camposDeError(err)
      if (Object.keys(campos).length > 0) setErrores(campos)
      else setErrorGeneral(mensajeDeError(err))
    } finally {
      setGuardando(false)
    }
  }

  async function confirmarAlternancia() {
    if (!sesion || !aAlternar) return
    setProcesando(true)
    try {
      if (aAlternar.activo) await casosUso.desactivarTutor(sesion, aAlternar.id)
      else await casosUso.reactivarTutor(sesion, aAlternar.id)
      setAviso(aAlternar.activo ? `${aAlternar.nombre} quedó desactivado y no puede iniciar sesión.` : `${aAlternar.nombre} volvió a estar activo.`)
      setAAlternar(null)
      carga.recargar()
    } catch (err) {
      setErrorGeneral(mensajeDeError(err))
      setAAlternar(null)
    } finally {
      setProcesando(false)
    }
  }

  return (
    <div className="animate__animated animate__fadeIn flex flex-col gap-5">
      <div>
        <h1 className="text-2xl sm:text-3xl">Tutores y asignaciones</h1>
        <p className="mt-1 text-sm text-tinta-500">
          Crea cuentas de tutores y revisa cuántos estudiantes tiene cada uno. Para asignar o reasignar un estudiante,
          edítalo en la <Link to={RUTAS.estudiantes} className="font-medium text-marca-700 hover:underline">lista de estudiantes</Link>.
        </p>
      </div>

      {aviso && <Aviso tipo="exito" alCerrar={() => setAviso(null)}>{aviso}</Aviso>}
      {errorGeneral && <Aviso tipo="error" alCerrar={() => setErrorGeneral(null)}>{errorGeneral}</Aviso>}

      <div className="grid gap-4 lg:grid-cols-5">
        <Tarjeta titulo="Crear tutor" descripcion="Recibirá su correo y la contraseña inicial que definas" className="lg:col-span-2">
          <form onSubmit={crear} noValidate className="flex flex-col gap-4">
            <CampoTexto regla={REGLAS_TUTOR.nombre} value={forma.nombre} error={errores.nombre} autoComplete="name" onChange={(e) => setForma({ ...forma, nombre: e.target.value })} />
            <CampoTexto regla={REGLAS_TUTOR.correo} type="email" icono="mail" value={forma.correo} error={errores.correo} onChange={(e) => setForma({ ...forma, correo: e.target.value })} />
            <CampoTexto regla={REGLAS_TUTOR.contrasena} type="password" icono="lock" value={forma.contrasena} error={errores.contrasena} ayuda="Mínimo 8 caracteres. Entrégala al tutor por un canal seguro." onChange={(e) => setForma({ ...forma, contrasena: e.target.value })} />
            <Boton type="submit" icono="person_add" cargando={guardando}>Crear tutor</Boton>
          </form>
        </Tarjeta>

        <div className="lg:col-span-3">
          {carga.cargando ? (
            <Cargando texto="Cargando tutores…" />
          ) : carga.error ? (
            <EstadoError descripcion={carga.error} alReintentar={carga.recargar} />
          ) : (carga.datos?.tutores.length ?? 0) === 0 ? (
            <EstadoVacio icono="supervisor_account" titulo="Sin tutores registrados" descripcion="Crea la primera cuenta de tutor con el formulario." />
          ) : (
            <Tarjeta titulo="Tutores registrados" sinRelleno>
              <ul className="divide-y divide-tinta-100">
                {carga.datos!.tutores.map((t) => (
                  <li key={t.id} className="flex flex-wrap items-center gap-3 px-5 py-4">
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-marca-50 text-sm font-bold text-marca-700" aria-hidden>
                      {t.nombre.replace(/^(Mtra\.|Mtro\.|Dra\.|Dr\.)\s*/, '').split(/\s+/).slice(0, 2).map((p) => p[0]).join('')}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate font-semibold text-tinta-900">{t.nombre}</span>
                      <span className="block truncate text-xs text-tinta-500">
                        {t.correo} · {t.rol === 'coordinador' ? 'Coordinación' : 'Tutor'} · {carga.datos!.conteo.get(t.id) ?? 0} estudiantes
                      </span>
                    </span>
                    <span className={`inline-flex h-6 items-center rounded-full px-2.5 text-xs font-semibold ${t.activo ? 'bg-exito-50 text-exito-700' : 'bg-tinta-50 text-tinta-500'}`}>
                      {t.activo ? 'Activo' : 'Desactivado'}
                    </span>
                    {t.rol === 'tutor' && (
                      <Boton tamano="sm" variante="secundario" icono={t.activo ? 'person_off' : 'person'} onClick={() => setAAlternar(t)}>
                        {t.activo ? 'Desactivar' : 'Reactivar'}
                      </Boton>
                    )}
                  </li>
                ))}
              </ul>
            </Tarjeta>
          )}
        </div>
      </div>

      <Modal
        abierto={aAlternar !== null}
        alCerrar={() => setAAlternar(null)}
        titulo={aAlternar?.activo ? 'Desactivar tutor' : 'Reactivar tutor'}
        pie={
          <>
            <Boton variante="secundario" onClick={() => setAAlternar(null)}>Cancelar</Boton>
            <Boton variante={aAlternar?.activo ? 'peligro' : 'primario'} cargando={procesando} onClick={confirmarAlternancia}>
              {aAlternar?.activo ? 'Sí, desactivar' : 'Sí, reactivar'}
            </Boton>
          </>
        }
      >
        <p className="pb-3 text-sm text-tinta-600">
          {aAlternar?.activo
            ? <>¿Desactivar a <strong className="text-tinta-900">{aAlternar.nombre}</strong>? No podrá iniciar sesión, pero sus estudiantes e historial se conservan.</>
            : <>¿Reactivar a <strong className="text-tinta-900">{aAlternar?.nombre}</strong>? Podrá iniciar sesión de nuevo.</>}
        </p>
      </Modal>
    </div>
  )
}
