import type {
  Alerta,
  EntradaBitacora,
  Estudiante,
  EvaluacionLogica,
  Factor,
  Intervencion,
  RegistroSemanal,
  Sesion,
  Usuario,
  UsuarioConCredencial,
} from '../../compartido/dominio/entidades';
import { ErrorConflicto, ErrorNoEncontrado } from '../../compartido/dominio/errores';
import { MENSAJES_ESTUDIANTE } from '../../compartido/dominio/reglas-campos';
import type * as Db from '../../generated/prisma/client';
import { Prisma } from '../../generated/prisma/client';

/**
 * Traducción Prisma ⇄ dominio (agente 03a). Los servicios nunca ven tipos de Prisma.
 * Los porcentajes se copian tal cual: null sigue siendo null ("Sin dato"), nunca 0 %.
 */

export function aUsuario(u: Db.Usuario): Usuario {
  return {
    id: u.id,
    nombre: u.nombre,
    apellidos: u.apellidos,
    correo: u.correo,
    rol: u.rol,
    activo: u.activo,
    createdAt: u.createdAt,
    updatedAt: u.updatedAt,
  };
}

export function aUsuarioConCredencial(u: Db.Usuario): UsuarioConCredencial {
  return { ...aUsuario(u), passwordHash: u.passwordHash };
}

export function aSesion(s: Db.Sesion): Sesion {
  return { id: s.id, usuarioId: s.usuarioId, tokenHash: s.tokenHash, expiraEn: s.expiraEn, revocada: s.revocada, creadaEn: s.creadaEn };
}

export function aEstudiante(e: Db.Estudiante): Estudiante {
  return {
    id: e.id,
    tutorId: e.tutorId,
    nombres: e.nombres,
    apellidos: e.apellidos,
    numeroControl: e.numeroControl,
    correoInstitucional: e.correoInstitucional,
    cuatrimestre: e.cuatrimestre as Estudiante['cuatrimestre'],
    grupo: e.grupo,
    activo: e.activo,
    createdAt: e.createdAt,
    updatedAt: e.updatedAt,
  };
}

export function aRegistro(r: Db.RegistroSemanal): RegistroSemanal {
  return {
    id: r.id,
    estudianteId: r.estudianteId,
    semana: r.semana,
    asistenciaPct: r.asistenciaPct,
    entregasPct: r.entregasPct,
    promedioPct: r.promedioPct,
    parcialesReprobados: r.parcialesReprobados,
    semanasSinEntregar: r.semanasSinEntregar,
    porcentajeGlobal: r.porcentajeGlobal,
    nivelRiesgo: r.nivelRiesgo,
    derechoEvaluacion: r.derechoEvaluacion,
    updatedAt: r.updatedAt,
  };
}

export function aAlerta(a: Db.Alerta): Alerta {
  return {
    id: a.id,
    estudianteId: a.estudianteId,
    tutorId: a.tutorId,
    semana: a.semana,
    nivelRiesgo: a.nivelRiesgo,
    porcentajeGlobal: a.porcentajeGlobal,
    factores: a.factoresJson as unknown as Factor[],
    logica: a.logicaJson as unknown as EvaluacionLogica,
    sinDerechoEvaluacion: a.sinDerechoEvaluacion,
    estado: a.estado,
    versionModelo: a.versionModelo,
    createdAt: a.createdAt,
  };
}

export function aIntervencion(i: Db.Intervencion): Intervencion {
  return {
    id: i.id,
    estudianteId: i.estudianteId,
    tutorId: i.tutorId,
    alertaId: i.alertaId,
    tipo: i.tipo,
    fecha: i.fecha,
    nota: i.nota,
    estado: i.estado,
    createdAt: i.createdAt,
    updatedAt: i.updatedAt,
  };
}

export function aEntradaBitacora(b: Db.BitacoraActividad): EntradaBitacora {
  return {
    id: b.id,
    usuarioId: b.usuarioId,
    estudianteId: b.estudianteId,
    accion: b.accion,
    detalle: (b.detalleJson as Record<string, unknown> | null) ?? null,
    umbralAplicado: b.umbralAplicado,
    versionModelo: b.versionModelo,
    createdAt: b.createdAt,
  };
}

/** Valor JSON para Prisma: `null` de JS se guarda como NULL de SQL. */
export function json(valor: unknown): Prisma.InputJsonValue | typeof Prisma.DbNull {
  return valor === null || valor === undefined ? Prisma.DbNull : (valor as Prisma.InputJsonValue);
}

/** Índices / columnas únicas → campo del formulario y mensaje exacto (409). */
const CAMPOS_UNICOS: Record<string, [campo: string, mensaje: string]> = {
  usuarios_correo_key: ['correo', 'Este correo ya está registrado'],
  correo: ['correo', 'Este correo ya está registrado'],
  estudiantes_numero_control_key: ['numeroControl', MENSAJES_ESTUDIANTE.numeroControlDuplicado],
  numeroControl: ['numeroControl', MENSAJES_ESTUDIANTE.numeroControlDuplicado],
  estudiantes_correo_institucional_key: ['correoInstitucional', MENSAJES_ESTUDIANTE.correoDuplicado],
  correoInstitucional: ['correoInstitucional', MENSAJES_ESTUDIANTE.correoDuplicado],
};

function camposDe(error: Prisma.PrismaClientKnownRequestError): string[] {
  const meta = error.meta as Record<string, unknown> | undefined;
  const target = meta?.target;
  if (Array.isArray(target)) return target.map(String);
  if (typeof target === 'string') return [target];
  // Con adaptadores (Prisma 7) viaja en driverAdapterError.cause.constraint: { index } o { fields }
  const restriccion = (meta?.driverAdapterError as { cause?: { constraint?: { index?: string; fields?: string[] } } } | undefined)?.cause
    ?.constraint;
  if (restriccion?.index) return [restriccion.index];
  return restriccion?.fields?.map((c) => c.replace(/"/g, '')) ?? [];
}

/**
 * Convierte errores de Prisma en errores de negocio:
 * P2002 (único repetido) → ErrorConflicto · P2025 (no existe) → ErrorNoEncontrado.
 */
export function traducirError(error: unknown, recurso: string): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      const errores: Record<string, string> = {};
      for (const columna of camposDe(error)) {
        const par = CAMPOS_UNICOS[columna];
        if (par) errores[par[0]] = par[1];
      }
      throw new ErrorConflicto(Object.keys(errores).length ? errores : { general: 'Ya existe un registro con esos datos' });
    }
    if (error.code === 'P2025') throw new ErrorNoEncontrado(recurso);
  }
  throw error;
}
