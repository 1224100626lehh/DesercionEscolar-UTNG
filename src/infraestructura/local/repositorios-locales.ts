import {
  normalizarAlerta,
  normalizarEntradaBitacora,
  normalizarEstudiante,
  normalizarIntervencion,
  normalizarRegistroSemanal,
  normalizarTutor,
  type Alerta,
  type EntradaBitacora,
  type Estudiante,
  type Intervencion,
  type RegistroSemanal,
  type Sesion,
  type Tutor,
} from '../../dominio/entidades'
import { ErrorCredenciales, ErrorNoEncontrado } from '../../dominio/errores'
import type {
  RepositorioAlertas,
  RepositorioBitacora,
  RepositorioEstudiantes,
  RepositorioIntervenciones,
  RepositorioRegistros,
  RepositorioSesion,
  RepositorioTutores,
} from '../../dominio/repositorios'
import { borrar, escribir, hashContrasena, leer, nuevoId } from './almacen'
import { asegurarSemilla, type Credencial } from './semilla'

async function coleccion<T>(clave: string, normalizar: (d: Partial<T>) => T): Promise<T[]> {
  await asegurarSemilla()
  return leer<Partial<T>[]>(clave, []).map(normalizar)
}

export const tutoresLocal: RepositorioTutores = {
  listar: () => coleccion<Tutor>('tutores', normalizarTutor),
  async obtener(id) {
    const t = (await this.listar()).find((x) => x.id === id)
    if (!t) throw new ErrorNoEncontrado('el tutor')
    return t
  },
  async verificarCredenciales(correo, contrasena) {
    await asegurarSemilla()
    const cred = leer<Credencial[]>('credenciales', []).find((c) => c.correo === correo)
    if (!cred || cred.hash !== (await hashContrasena(contrasena))) throw new ErrorCredenciales()
    return { tutor: await this.obtener(cred.tutorId) }
  },
}

export const estudiantesLocal: RepositorioEstudiantes = {
  async listar(filtro) {
    const todos = await coleccion<Estudiante>('estudiantes', normalizarEstudiante)
    return todos
      .filter((e) => !filtro?.tutorId || e.tutorId === filtro.tutorId)
      .filter((e) => !filtro?.cuatrimestre || e.cuatrimestre === filtro.cuatrimestre)
      .sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
  },
  async obtener(id) {
    const e = (await coleccion<Estudiante>('estudiantes', normalizarEstudiante)).find((x) => x.id === id)
    if (!e) throw new ErrorNoEncontrado('el estudiante')
    return e
  },
}

export const registrosLocal: RepositorioRegistros = {
  async listarPorEstudiante(estudianteId) {
    const todos = await coleccion<RegistroSemanal>('registros', normalizarRegistroSemanal)
    return todos.filter((r) => r.estudianteId === estudianteId).sort((a, b) => a.semana - b.semana)
  },
  async guardar(datos) {
    const todos = await coleccion<RegistroSemanal>('registros', normalizarRegistroSemanal)
    const existente = todos.find((r) => r.estudianteId === datos.estudianteId && r.semana === datos.semana)
    const registro = normalizarRegistroSemanal({ ...datos, id: existente?.id ?? nuevoId('reg') })
    escribir('registros', [...todos.filter((r) => r.id !== registro.id), registro])
    return registro
  },
}

export const alertasLocal: RepositorioAlertas = {
  async listar(filtro) {
    const todas = await coleccion<Alerta>('alertas', normalizarAlerta)
    return todas
      .filter((a) => !filtro?.tutorId || a.tutorId === filtro.tutorId)
      .filter((a) => !filtro?.estudianteId || a.estudianteId === filtro.estudianteId)
      .filter((a) => !filtro?.semana || a.semana === filtro.semana)
      .sort((a, b) => b.fecha.localeCompare(a.fecha))
  },
  async obtener(id) {
    const a = (await coleccion<Alerta>('alertas', normalizarAlerta)).find((x) => x.id === id)
    if (!a) throw new ErrorNoEncontrado('la alerta')
    return a
  },
  async guardar(datos) {
    const todas = await coleccion<Alerta>('alertas', normalizarAlerta)
    const alerta = normalizarAlerta({ ...datos, id: nuevoId('ale') })
    escribir('alertas', [...todas, alerta])
    return alerta
  },
  async cambiarEstado(id, estado) {
    const todas = await coleccion<Alerta>('alertas', normalizarAlerta)
    const alerta = todas.find((a) => a.id === id)
    if (!alerta) throw new ErrorNoEncontrado('la alerta')
    const actualizada = { ...alerta, estado }
    escribir('alertas', todas.map((a) => (a.id === id ? actualizada : a)))
    return actualizada
  },
}

export const bitacoraLocal: RepositorioBitacora = {
  async listar(filtro) {
    const todas = await coleccion<EntradaBitacora>('bitacora', normalizarEntradaBitacora)
    return todas
      .filter((b) => !filtro?.tutorId || b.tutorId === filtro.tutorId)
      .filter((b) => !filtro?.estudianteId || b.estudianteId === filtro.estudianteId)
      .sort((a, b) => b.fecha.localeCompare(a.fecha))
  },
  async registrar(datos) {
    const todas = await coleccion<EntradaBitacora>('bitacora', normalizarEntradaBitacora)
    const entrada = normalizarEntradaBitacora({ ...datos, id: nuevoId('bit'), fecha: new Date().toISOString() })
    escribir('bitacora', [...todas, entrada])
    return entrada
  },
}

export const intervencionesLocal: RepositorioIntervenciones = {
  async listarPorAlerta(alertaId) {
    return (await coleccion<Intervencion>('intervenciones', normalizarIntervencion)).filter((i) => i.alertaId === alertaId)
  },
  async listarPorEstudiante(estudianteId) {
    return (await coleccion<Intervencion>('intervenciones', normalizarIntervencion)).filter(
      (i) => i.estudianteId === estudianteId,
    )
  },
  async guardar(datos) {
    const todas = await coleccion<Intervencion>('intervenciones', normalizarIntervencion)
    const intervencion = normalizarIntervencion({ ...datos, id: nuevoId('int'), fecha: new Date().toISOString() })
    escribir('intervenciones', [...todas, intervencion])
    return intervencion
  },
}

export const sesionLocal: RepositorioSesion = {
  obtener: () => leer<Sesion | null>('sesion', null),
  guardar: (sesion) => escribir('sesion', sesion),
  cerrar: () => borrar('sesion'),
}
