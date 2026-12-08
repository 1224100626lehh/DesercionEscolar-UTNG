import {
  normalizarAlerta,
  normalizarEntradaBitacora,
  normalizarEstudiante,
  normalizarIntervencion,
  normalizarRegistroSemanal,
  normalizarTutor,
} from '../../dominio/entidades'
import { ErrorCredenciales, ErrorNegocio, ErrorNoEncontrado, ErrorValidacion, ErrorAcceso } from '../../dominio/errores'
import type {
  RepositorioAlertas,
  RepositorioBitacora,
  RepositorioEstudiantes,
  RepositorioIntervenciones,
  RepositorioRegistros,
  RepositorioTutores,
} from '../../dominio/repositorios'
import { sesionLocal } from '../local/repositorios-locales'

/**
 * Implementación de los MISMOS contratos contra la API NestJS (agentes backend).
 * Se activa definiendo `VITE_API_URL` (por ejemplo http://localhost:3000/api).
 * Rutas propuestas; el backend debe respetarlas o el integrador las ajusta aquí.
 */
const BASE = import.meta.env.VITE_API_URL as string | undefined

async function http<T>(ruta: string, opciones: RequestInit = {}): Promise<T> {
  const token = sesionLocal.obtener()?.token
  let respuesta: Response
  try {
    respuesta = await fetch(`${BASE}${ruta}`, {
      ...opciones,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...opciones.headers,
      },
    })
  } catch {
    throw new ErrorNegocio('No hay conexión con el servidor.', 'RED')
  }
  if (respuesta.ok) return respuesta.status === 204 ? (undefined as T) : ((await respuesta.json()) as T)
  const cuerpo = await respuesta.json().catch(() => ({}))
  if (respuesta.status === 400 && cuerpo.campos) throw new ErrorValidacion(cuerpo.campos)
  if (respuesta.status === 401) throw new ErrorCredenciales()
  if (respuesta.status === 403) throw new ErrorAcceso()
  if (respuesta.status === 404) throw new ErrorNoEncontrado('el recurso')
  throw new ErrorNegocio(cuerpo.mensaje ?? 'Ocurrió un error en el servidor.')
}

const qs = (filtro?: Record<string, unknown>) => {
  const p = new URLSearchParams()
  for (const [k, v] of Object.entries(filtro ?? {})) if (v !== undefined) p.set(k, String(v))
  const s = p.toString()
  return s ? `?${s}` : ''
}
const post = (body: unknown): RequestInit => ({ method: 'POST', body: JSON.stringify(body) })

const patch = (body: unknown): RequestInit => ({ method: 'PATCH', body: JSON.stringify(body) })

export const tutoresApi: RepositorioTutores = {
  listar: async () => (await http<unknown[]>('/tutores')).map((t) => normalizarTutor(t as object)),
  obtener: async (id) => normalizarTutor(await http(`/tutores/${id}`)),
  verificarCredenciales: async (correo, contrasena) => {
    const r = await http<{ tutor: object; token: string }>('/auth/login', post({ correo, contrasena }))
    return { tutor: normalizarTutor(r.tutor), token: r.token }
  },
  guardar: async (datos) => normalizarTutor(await http('/tutores', post(datos))),
  actualizar: async (id, cambios) => normalizarTutor(await http(`/tutores/${id}`, patch(cambios))),
}

export const estudiantesApi: RepositorioEstudiantes = {
  listar: async (f) => (await http<object[]>(`/estudiantes${qs(f)}`)).map(normalizarEstudiante),
  obtener: async (id) => normalizarEstudiante(await http(`/estudiantes/${id}`)),
  guardar: async (datos) => normalizarEstudiante(await http('/estudiantes', post(datos))),
  actualizar: async (id, cambios) =>
    normalizarEstudiante(await http(`/estudiantes/${id}`, patch(cambios))),
}

export const registrosApi: RepositorioRegistros = {
  listarPorEstudiante: async (id) => (await http<object[]>(`/estudiantes/${id}/registros`)).map(normalizarRegistroSemanal),
  guardar: async (r) => normalizarRegistroSemanal(await http(`/estudiantes/${r.estudianteId}/registros`, post(r))),
}

export const alertasApi: RepositorioAlertas = {
  listar: async (f) => (await http<object[]>(`/alertas${qs(f)}`)).map(normalizarAlerta),
  obtener: async (id) => normalizarAlerta(await http(`/alertas/${id}`)),
  guardar: async (a) => normalizarAlerta(await http('/alertas', post(a))),
  cambiarEstado: async (id, estado) =>
    normalizarAlerta(await http(`/alertas/${id}`, { method: 'PATCH', body: JSON.stringify({ estado }) })),
}

export const bitacoraApi: RepositorioBitacora = {
  listar: async (f) => (await http<object[]>(`/bitacora${qs(f)}`)).map(normalizarEntradaBitacora),
  registrar: async (e) => normalizarEntradaBitacora(await http('/bitacora', post(e))),
}

export const intervencionesApi: RepositorioIntervenciones = {
  listar: async (f) => (await http<object[]>(`/intervenciones${qs(f)}`)).map(normalizarIntervencion),
  listarPorAlerta: async (id) => (await http<object[]>(`/alertas/${id}/intervenciones`)).map(normalizarIntervencion),
  listarPorEstudiante: async (id) => (await http<object[]>(`/estudiantes/${id}/intervenciones`)).map(normalizarIntervencion),
  obtener: async (id) => normalizarIntervencion(await http(`/intervenciones/${id}`)),
  guardar: async (i) =>
    normalizarIntervencion(await http(i.alertaId ? `/alertas/${i.alertaId}/intervenciones` : '/intervenciones', post(i))),
  actualizar: async (id, cambios) =>
    normalizarIntervencion(await http(`/intervenciones/${id}`, patch(cambios))),
}
