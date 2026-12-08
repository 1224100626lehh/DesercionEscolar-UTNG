import { ErrorValidacion } from './errores';

/**
 * Reglas de campos del dominio. Son la tabla de campos y mensajes EXACTOS que comparten
 * el backend y los formularios del frontend (agentes 03b y 04). Los DTO no validan:
 * los casos de uso llaman a `validarFormulario` y el filtro global responde
 * `400 { errores: { campo: mensaje } }` con todos los campos inválidos a la vez.
 *
 * Orden de validación: vacío → formato → longitud → rango → opción.
 * Un campo vacío NUNCA se convierte en 0.
 */
export type TipoCampo = 'texto' | 'correo' | 'contrasena' | 'entero' | 'porcentaje' | 'opcion' | 'fecha' | 'id';

export interface ReglaCampo {
  tipo: TipoCampo;
  etiqueta: string;
  obligatorio: boolean;
  /** Mensaje cuando falta el valor. */
  mensajeVacio?: string;
  longitudMinima?: { valor: number; mensaje: string };
  /** Patrones que el texto debe cumplir (o no cumplir con `negar`). */
  patrones?: { regex: RegExp; mensaje: string; negar?: boolean }[];
  rango?: { minimo: number; maximo: number; mensaje: string };
  opciones?: { valores: readonly (string | number)[]; mensaje: string };
  noFutura?: string;
}

export type ReglasFormulario = Record<string, ReglaCampo>;

export const OBLIGATORIO = 'Este campo es obligatorio';
const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const CON_NUMEROS = /\d/;
const SOLO_DIGITOS = /^\d+$/;
const MENSAJE_PORCENTAJE = 'El porcentaje debe estar entre 0 % y 100 %';

export function esVacio(valor: unknown): boolean {
  return valor === undefined || valor === null || (typeof valor === 'string' && valor.trim() === '');
}

export function validarCampo(regla: ReglaCampo, valorCrudo: unknown): string | null {
  if (esVacio(valorCrudo)) return regla.obligatorio ? (regla.mensajeVacio ?? OBLIGATORIO) : null;
  const valor = typeof valorCrudo === 'string' ? valorCrudo.trim() : valorCrudo;

  if (regla.tipo === 'entero' || regla.tipo === 'porcentaje') {
    const n = typeof valor === 'number' ? valor : Number(valor);
    const fuera = regla.rango?.mensaje ?? 'Escribe un número válido';
    if (!Number.isFinite(n)) return fuera;
    if (regla.tipo === 'entero' && !Number.isInteger(n)) return fuera;
    if (regla.rango && (n < regla.rango.minimo || n > regla.rango.maximo)) return regla.rango.mensaje;
    if (regla.opciones && !regla.opciones.valores.includes(n)) return regla.opciones.mensaje;
    return null;
  }

  if (regla.tipo === 'fecha') {
    const fecha = new Date(String(valor));
    if (Number.isNaN(fecha.getTime())) return 'Ingresa una fecha válida';
    if (regla.noFutura) {
      const finDeHoy = new Date();
      finDeHoy.setHours(23, 59, 59, 999);
      if (fecha > finDeHoy) return regla.noFutura;
    }
    return null;
  }

  const texto = String(valor);
  for (const p of regla.patrones ?? []) {
    const coincide = p.regex.test(texto);
    if (p.negar ? coincide : !coincide) return p.mensaje;
  }
  if (regla.longitudMinima && texto.length < regla.longitudMinima.valor) return regla.longitudMinima.mensaje;
  if (regla.opciones && !regla.opciones.valores.includes(texto)) return regla.opciones.mensaje;
  return null;
}

/** Valida todos los campos a la vez. Lanza ErrorValidacion con un mensaje por campo. */
export function validarFormulario(
  reglas: ReglasFormulario,
  datos: Record<string, unknown>,
  omitir: readonly string[] = [],
): void {
  const errores: Record<string, string> = {};
  for (const [campo, regla] of Object.entries(reglas)) {
    if (omitir.includes(campo)) continue;
    const error = validarCampo(regla, datos?.[campo]);
    if (error) errores[campo] = error;
  }
  if (Object.keys(errores).length > 0) throw new ErrorValidacion(errores);
}

// ---------------------------------------------------------------------------
// Formularios del Caso C
// ---------------------------------------------------------------------------

/** POST /api/auth/login — agente 03b */
export const REGLAS_LOGIN = {
  correo: {
    tipo: 'correo',
    etiqueta: 'Correo institucional',
    obligatorio: true,
    patrones: [{ regex: CORREO, mensaje: 'Ingresa un correo electrónico válido' }],
  },
  password: {
    tipo: 'contrasena',
    etiqueta: 'Contraseña',
    obligatorio: true,
    longitudMinima: { valor: 6, mensaje: 'La contraseña debe tener al menos 6 caracteres' },
  },
} satisfies ReglasFormulario;

const nombrePropio = (etiqueta: string): ReglaCampo => ({
  tipo: 'texto',
  etiqueta,
  obligatorio: true,
  patrones: [{ regex: CON_NUMEROS, negar: true, mensaje: 'No debe contener números' }],
  longitudMinima: { valor: 2, mensaje: 'Debe tener al menos 2 caracteres' },
});

/** POST/PUT /api/estudiantes — agente 04 */
export const REGLAS_ESTUDIANTE = {
  nombres: nombrePropio('Nombres'),
  apellidos: nombrePropio('Apellidos'),
  numeroControl: {
    tipo: 'texto',
    etiqueta: 'Número de control',
    obligatorio: true,
    patrones: [{ regex: SOLO_DIGITOS, mensaje: 'Solo debe contener dígitos' }],
  },
  correoInstitucional: {
    tipo: 'correo',
    etiqueta: 'Correo institucional',
    obligatorio: true,
    patrones: [{ regex: CORREO, mensaje: 'Ingresa un correo institucional válido' }],
  },
  cuatrimestre: {
    tipo: 'entero',
    etiqueta: 'Cuatrimestre',
    obligatorio: true,
    rango: { minimo: 1, maximo: 3, mensaje: 'Solo se permiten los cuatrimestres 1.º, 2.º o 3.º' },
  },
  grupo: {
    tipo: 'texto',
    etiqueta: 'Grupo',
    obligatorio: true,
    longitudMinima: { valor: 2, mensaje: 'Ingresa un grupo válido' },
  },
  tutorId: {
    tipo: 'id',
    etiqueta: 'Tutor',
    obligatorio: true,
    mensajeVacio: 'Debes seleccionar un tutor activo',
  },
} satisfies ReglasFormulario;

export const MENSAJES_ESTUDIANTE = {
  numeroControlDuplicado: 'Este número de control ya está registrado',
  numeroControlInmutable: 'El número de control no se puede modificar',
  correoDuplicado: 'Este correo institucional ya está registrado',
  tutorInvalido: 'El tutor seleccionado no existe o está inactivo',
} as const;

const porcentaje = (etiqueta: string): ReglaCampo => ({
  tipo: 'porcentaje',
  etiqueta,
  obligatorio: true,
  rango: { minimo: 0, maximo: 100, mensaje: MENSAJE_PORCENTAJE },
});

/** POST /api/estudiantes/:id/simular y PUT /api/estudiantes/:id/semanas/:semana — agente 04 */
export const REGLAS_REGISTRO_SEMANAL = {
  semana: {
    tipo: 'entero',
    etiqueta: 'Semana',
    obligatorio: true,
    mensajeVacio: 'La semana debe estar entre 1 y 6',
    rango: { minimo: 1, maximo: 6, mensaje: 'La semana debe estar entre 1 y 6' },
  },
  asistenciaPct: porcentaje('Asistencia'),
  entregasPct: porcentaje('Entregas a tiempo'),
  promedioPct: porcentaje('Promedio del parcial'),
  /** Opcionales: alimentan P y T de G ≡ (A ∧ P) ∨ T. Sin dato → la proposición se evalúa falsa. */
  parcialesReprobados: {
    tipo: 'entero',
    etiqueta: 'Parciales reprobados',
    obligatorio: false,
    rango: { minimo: 0, maximo: 6, mensaje: 'Debe ser un número entero entre 0 y 6' },
  },
  semanasSinEntregar: {
    tipo: 'entero',
    etiqueta: 'Semanas consecutivas sin entregar',
    obligatorio: false,
    rango: { minimo: 0, maximo: 6, mensaje: 'Debe ser un número entero entre 0 y 6' },
  },
} satisfies ReglasFormulario;

export const TIPOS_INTERVENCION = ['CONVERSACION', 'CANALIZACION', 'SEGUIMIENTO_TAREAS', 'OTRO'] as const;
export const ESTADOS_INTERVENCION = ['PENDIENTE', 'EN_SEGUIMIENTO', 'CERRADA'] as const;

/** POST/PUT /api/intervenciones — agente 04 */
export const REGLAS_INTERVENCION = {
  estudianteId: { tipo: 'id', etiqueta: 'Estudiante', obligatorio: true },
  tipo: {
    tipo: 'opcion',
    etiqueta: 'Tipo de intervención',
    obligatorio: true,
    mensajeVacio: 'Selecciona un tipo de intervención válido',
    opciones: { valores: TIPOS_INTERVENCION, mensaje: 'Selecciona un tipo de intervención válido' },
  },
  fecha: {
    tipo: 'fecha',
    etiqueta: 'Fecha',
    obligatorio: true,
    noFutura: 'La fecha no puede ser posterior al día de hoy',
  },
  nota: {
    tipo: 'texto',
    etiqueta: 'Nota',
    obligatorio: true,
    longitudMinima: { valor: 10, mensaje: 'La nota debe tener al menos 10 caracteres' },
  },
  estado: {
    tipo: 'opcion',
    etiqueta: 'Estado',
    obligatorio: false,
    opciones: { valores: ESTADOS_INTERVENCION, mensaje: 'Selecciona un estado válido' },
  },
} satisfies ReglasFormulario;

export const MENSAJES_INTERVENCION = {
  estudianteAjeno: 'El estudiante no pertenece a tu grupo asignado',
} as const;
