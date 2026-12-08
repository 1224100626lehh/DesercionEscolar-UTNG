import { ErrorNegocio } from '../../dominio/errores'

/** Acceso mínimo a localStorage con prefijo y manejo de errores. */
const PREFIJO = 'utng-desercion:'

export function leer<T>(clave: string, defecto: T): T {
  try {
    const crudo = localStorage.getItem(PREFIJO + clave)
    return crudo ? (JSON.parse(crudo) as T) : defecto
  } catch {
    return defecto
  }
}

export function escribir<T>(clave: string, valor: T): void {
  try {
    localStorage.setItem(PREFIJO + clave, JSON.stringify(valor))
  } catch {
    throw new ErrorNegocio('No se pudo guardar la información en este navegador.', 'ALMACENAMIENTO')
  }
}

export function borrar(clave: string): void {
  localStorage.removeItem(PREFIJO + clave)
}

export function nuevoId(prefijo: string): string {
  return `${prefijo}_${crypto.randomUUID().slice(0, 8)}`
}

/** SHA-256 en hexadecimal; las contraseñas nunca se guardan en claro. */
export async function hashContrasena(contrasena: string): Promise<string> {
  const datos = new TextEncoder().encode(contrasena)
  const digest = await crypto.subtle.digest('SHA-256', datos)
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, '0')).join('')
}
