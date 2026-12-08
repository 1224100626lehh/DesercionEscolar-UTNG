import type { Estudiante, RegistroSemanal, Tutor } from '../../dominio/entidades'
import { escribir, hashContrasena, leer } from './almacen'

/**
 * Datos simulados para desarrollo. Contraseña de prueba de todas las cuentas: `Tutor2026!`
 * (solo para la demo local; no es una credencial real).
 */
export const CONTRASENA_DEMO = 'Tutor2026!'
const VERSION_SEMILLA = 1

export const TUTORES_SEMILLA: Tutor[] = [
  { id: 'tut_01', nombre: 'Mtra. Laura Ramírez', correo: 'laura.ramirez@utng.edu.mx', rol: 'tutor' },
  { id: 'tut_02', nombre: 'Mtro. Carlos Mendoza', correo: 'carlos.mendoza@utng.edu.mx', rol: 'tutor' },
  { id: 'coo_01', nombre: 'Dra. Patricia Vega', correo: 'coordinacion@utng.edu.mx', rol: 'coordinador' },
]

const nombres = [
  ['Andrea Luna Torres', 1, 'GTI111', 'tut_01'],
  ['Bruno Castillo Ruiz', 1, 'GTI111', 'tut_01'],
  ['Camila Ortega Ríos', 1, 'GTI111', 'tut_01'],
  ['Diego Navarro Sol', 2, 'GTI121', 'tut_01'],
  ['Elena Paredes Gil', 2, 'GTI121', 'tut_01'],
  ['Fernando Rojas Lara', 3, 'GTI131', 'tut_01'],
  ['Gabriela Silva Mora', 1, 'GTI112', 'tut_02'],
  ['Héctor Campos Vela', 1, 'GTI112', 'tut_02'],
  ['Irene Fuentes Paz', 2, 'GTI122', 'tut_02'],
  ['Jorge Medina Cruz', 2, 'GTI122', 'tut_02'],
  ['Karla Ibarra León', 3, 'GTI132', 'tut_02'],
  ['Luis Aguilar Ponce', 3, 'GTI132', 'tut_02'],
] as const

export const ESTUDIANTES_SEMILLA: Estudiante[] = nombres.map(([nombre, cuatrimestre, grupo, tutorId], i) => ({
  id: `est_${String(i + 1).padStart(2, '0')}`,
  matricula: `12241${String(i + 1).padStart(5, '0')}`,
  nombre,
  cuatrimestre,
  grupo,
  tutorId,
}))

/** Perfiles variados (sin datos de origen socioeconómico, ver Riesgo 2 del informe). */
type Perfil = [asistencia: number, entregas: number, parcial: number, reprobados: number, sinEntregar: number]
const perfiles: Perfil[][] = [
  [[100, 100, 92, 0, 0], [96, 95, 90, 0, 0], [95, 92, 88, 0, 0]], // estable
  [[90, 80, 75, 0, 0], [78, 60, 65, 1, 1], [68, 45, 58, 2, 2]], // en descenso
  [[85, 90, 80, 0, 0], [88, 92, 84, 0, 0], [90, 95, 86, 0, 0]], // mejora
  [[70, 50, 60, 1, 1], [62, 30, 52, 2, 2], [55, 10, 45, 2, 3]], // riesgo alto
  [[100, 70, 70, 0, 0], [95, 66, 72, 0, 1], [92, 60, 74, 1, 1]], // medio por entregas
  [[80, 85, 78, 0, 0], [82, 88, 80, 0, 0], [84, 90, 82, 0, 0]], // límite del 85 %
]

export const REGISTROS_SEMILLA: RegistroSemanal[] = ESTUDIANTES_SEMILLA.flatMap((est, i) =>
  perfiles[i % perfiles.length].map(([asistencia, entregas, promedioParcial, parcialesReprobados, semanasSinEntregar], s) => ({
    id: `reg_${est.id}_s${s + 1}`,
    estudianteId: est.id,
    semana: s + 1,
    asistencia,
    entregas,
    promedioParcial,
    parcialesReprobados,
    semanasSinEntregar,
    fecha: new Date(2026, 8, 7 + s * 7).toISOString(),
  })),
)

export interface Credencial {
  tutorId: string
  correo: string
  hash: string
}

let cargando: Promise<void> | null = null

/** Siembra localStorage una sola vez (o si cambia la versión de la semilla). */
export function asegurarSemilla(): Promise<void> {
  if (leer<number>('semilla', 0) === VERSION_SEMILLA) return Promise.resolve()
  cargando ??= (async () => {
    const hash = await hashContrasena(CONTRASENA_DEMO)
    escribir('tutores', TUTORES_SEMILLA)
    escribir<Credencial[]>('credenciales', TUTORES_SEMILLA.map((t) => ({ tutorId: t.id, correo: t.correo, hash })))
    escribir('estudiantes', ESTUDIANTES_SEMILLA)
    escribir('registros', REGISTROS_SEMILLA)
    escribir('alertas', [])
    escribir('bitacora', [])
    escribir('intervenciones', [])
    escribir('semilla', VERSION_SEMILLA)
  })()
  return cargando
}

/** Borra todo y vuelve a sembrar (útil para el simulador y QA). */
export async function reiniciarDatos(): Promise<void> {
  escribir('semilla', 0)
  cargando = null
  await asegurarSemilla()
}
