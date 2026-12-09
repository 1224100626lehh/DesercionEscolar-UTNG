import { Injectable } from '@nestjs/common';
import type { Alerta, EntradaBitacora, Estudiante, EstadoAlerta, Intervencion, Pagina, RegistroSemanal, Sesion, Usuario, UsuarioConCredencial } from '../../compartido/dominio/entidades';
import type {
  FiltroPaginado,
  RepositorioAlertas,
  RepositorioBitacora,
  RepositorioEstudiantes,
  RepositorioIntervenciones,
  RepositorioRegistros,
  RepositorioSesiones,
  RepositorioUsuarios,
} from '../../compartido/dominio/puertos';
import type { NivelRiesgo } from '../../compartido/dominio/reglas-porcentuales';
import type { Prisma } from '../../generated/prisma/client';
import {
  aAlerta,
  aEntradaBitacora,
  aEstudiante,
  aIntervencion,
  aRegistro,
  aSesion,
  aUsuario,
  aUsuarioConCredencial,
  json,
  traducirError,
} from './mapeadores';
import { pagina, paginar, textoBusqueda } from './paginacion';
import { PrismaServicio } from './prisma.servicio';

/**
 * Implementaciones Prisma de los puertos de `compartido/dominio/puertos.ts` (agente 03a).
 * Solo persisten y consultan: no validan formularios, no calculan riesgo ni deciden permisos.
 */

const insensible = (texto: string) => ({ contains: texto, mode: 'insensitive' as const });

@Injectable()
export class UsuariosPrismaRepositorio implements RepositorioUsuarios {
  constructor(private readonly prisma: PrismaServicio) {}

  async buscarPorCorreo(correo: string): Promise<UsuarioConCredencial | null> {
    const u = await this.prisma.usuario.findUnique({ where: { correo: correo.trim().toLowerCase() } });
    return u ? aUsuarioConCredencial(u) : null;
  }

  async obtener(id: string): Promise<Usuario | null> {
    const u = await this.prisma.usuario.findUnique({ where: { id } });
    return u ? aUsuario(u) : null;
  }

  async listar(filtro: FiltroPaginado & { rol?: Usuario['rol']; activo?: boolean }): Promise<Pagina<Usuario>> {
    const { page, limit, skip, take } = paginar(filtro);
    const texto = textoBusqueda(filtro.search);
    const where: Prisma.UsuarioWhereInput = {
      rol: filtro.rol,
      activo: filtro.activo,
      ...(texto && { OR: [{ nombre: insensible(texto) }, { apellidos: insensible(texto) }, { correo: insensible(texto) }] }),
    };
    const [filas, total] = await this.prisma.$transaction([
      this.prisma.usuario.findMany({ where, skip, take, orderBy: [{ apellidos: 'asc' }, { nombre: 'asc' }] }),
      this.prisma.usuario.count({ where }),
    ]);
    return pagina(filas.map(aUsuario), total, page, limit);
  }

  async crear(datos: Omit<UsuarioConCredencial, 'id' | 'createdAt' | 'updatedAt'>): Promise<Usuario> {
    try {
      return aUsuario(await this.prisma.usuario.create({ data: { ...datos, correo: datos.correo.trim().toLowerCase() } }));
    } catch (e) {
      traducirError(e, 'el usuario');
    }
  }

  async actualizar(id: string, cambios: Partial<Omit<UsuarioConCredencial, 'id' | 'createdAt'>>): Promise<Usuario> {
    const data = { ...cambios };
    delete data.updatedAt;
    if (data.correo) data.correo = data.correo.trim().toLowerCase();
    try {
      return aUsuario(await this.prisma.usuario.update({ where: { id }, data }));
    } catch (e) {
      traducirError(e, 'el usuario');
    }
  }
}

@Injectable()
export class SesionesPrismaRepositorio implements RepositorioSesiones {
  constructor(private readonly prisma: PrismaServicio) {}

  async crear(datos: Omit<Sesion, 'id' | 'creadaEn' | 'revocada'>): Promise<Sesion> {
    return aSesion(await this.prisma.sesion.create({ data: datos }));
  }

  /** Solo devuelve la sesión si no está revocada, no ha expirado y su usuario sigue activo. */
  async buscarVigente(id: string): Promise<Sesion | null> {
    const s = await this.prisma.sesion.findFirst({
      where: { id, revocada: false, expiraEn: { gt: new Date() }, usuario: { activo: true } },
    });
    return s ? aSesion(s) : null;
  }

  async revocar(id: string): Promise<void> {
    await this.prisma.sesion.updateMany({ where: { id, revocada: false }, data: { revocada: true } });
  }
}

@Injectable()
export class EstudiantesPrismaRepositorio implements RepositorioEstudiantes {
  constructor(private readonly prisma: PrismaServicio) {}

  async obtener(id: string): Promise<Estudiante | null> {
    const e = await this.prisma.estudiante.findUnique({ where: { id } });
    return e ? aEstudiante(e) : null;
  }

  async listar(filtro: FiltroPaginado & { tutorId?: string; cuatrimestre?: number; activo?: boolean }): Promise<Pagina<Estudiante>> {
    const { page, limit, skip, take } = paginar(filtro);
    const texto = textoBusqueda(filtro.search);
    const where: Prisma.EstudianteWhereInput = {
      tutorId: filtro.tutorId,
      cuatrimestre: filtro.cuatrimestre,
      activo: filtro.activo,
      ...(texto && {
        OR: [
          { nombres: insensible(texto) },
          { apellidos: insensible(texto) },
          { numeroControl: { contains: texto } },
          { correoInstitucional: insensible(texto) },
          { grupo: insensible(texto) },
        ],
      }),
    };
    const [filas, total] = await this.prisma.$transaction([
      this.prisma.estudiante.findMany({ where, skip, take, orderBy: [{ apellidos: 'asc' }, { nombres: 'asc' }] }),
      this.prisma.estudiante.count({ where }),
    ]);
    return pagina(filas.map(aEstudiante), total, page, limit);
  }

  async existeNumeroControl(numeroControl: string, excluirId?: string): Promise<boolean> {
    const n = await this.prisma.estudiante.count({ where: { numeroControl: numeroControl.trim(), ...(excluirId && { NOT: { id: excluirId } }) } });
    return n > 0;
  }

  async existeCorreo(correo: string, excluirId?: string): Promise<boolean> {
    const n = await this.prisma.estudiante.count({
      where: { correoInstitucional: correo.trim().toLowerCase(), ...(excluirId && { NOT: { id: excluirId } }) },
    });
    return n > 0;
  }

  async crear(datos: Omit<Estudiante, 'id' | 'createdAt' | 'updatedAt' | 'activo'>): Promise<Estudiante> {
    try {
      const e = await this.prisma.estudiante.create({
        data: { ...datos, numeroControl: datos.numeroControl.trim(), correoInstitucional: datos.correoInstitucional.trim().toLowerCase() },
      });
      return aEstudiante(e);
    } catch (e) {
      traducirError(e, 'el estudiante');
    }
  }

  /** El número de control es inmutable: aunque llegue en `cambios`, no se escribe. */
  async actualizar(id: string, cambios: Partial<Omit<Estudiante, 'id' | 'numeroControl' | 'createdAt'>>): Promise<Estudiante> {
    const data: Partial<Estudiante> = { ...cambios };
    delete data.updatedAt;
    delete data.numeroControl;
    if (data.correoInstitucional) data.correoInstitucional = data.correoInstitucional.trim().toLowerCase();
    try {
      return aEstudiante(await this.prisma.estudiante.update({ where: { id }, data }));
    } catch (e) {
      traducirError(e, 'el estudiante');
    }
  }
}

@Injectable()
export class RegistrosPrismaRepositorio implements RepositorioRegistros {
  constructor(private readonly prisma: PrismaServicio) {}

  async listarPorEstudiante(estudianteId: string): Promise<RegistroSemanal[]> {
    const filas = await this.prisma.registroSemanal.findMany({ where: { estudianteId }, orderBy: { semana: 'asc' } });
    return filas.map(aRegistro);
  }

  /** Upsert por (estudiante, semana). Los null se guardan como null: "Sin dato", nunca 0 %. */
  async guardar(datos: Omit<RegistroSemanal, 'id' | 'updatedAt'>): Promise<RegistroSemanal> {
    const { estudianteId, semana, ...valores } = datos;
    try {
      const r = await this.prisma.registroSemanal.upsert({
        where: { estudianteId_semana: { estudianteId, semana } },
        create: { estudianteId, semana, ...valores },
        update: valores,
      });
      return aRegistro(r);
    } catch (e) {
      traducirError(e, 'el estudiante');
    }
  }
}

@Injectable()
export class AlertasPrismaRepositorio implements RepositorioAlertas {
  constructor(private readonly prisma: PrismaServicio) {}

  async obtener(id: string): Promise<Alerta | null> {
    const a = await this.prisma.alerta.findUnique({ where: { id } });
    return a ? aAlerta(a) : null;
  }

  async listar(
    filtro: FiltroPaginado & { tutorId?: string; estado?: EstadoAlerta; nivelRiesgo?: NivelRiesgo; semana?: number },
  ): Promise<Pagina<Alerta>> {
    const { page, limit, skip, take } = paginar(filtro);
    const texto = textoBusqueda(filtro.search);
    const where: Prisma.AlertaWhereInput = {
      tutorId: filtro.tutorId,
      estado: filtro.estado,
      nivelRiesgo: filtro.nivelRiesgo,
      semana: filtro.semana,
      ...(texto && {
        estudiante: { OR: [{ nombres: insensible(texto) }, { apellidos: insensible(texto) }, { numeroControl: { contains: texto } }] },
      }),
    };
    const [filas, total] = await this.prisma.$transaction([
      // Las más recientes primero; a igual fecha, el riesgo alto antes (orden del enum).
      this.prisma.alerta.findMany({ where, skip, take, orderBy: [{ createdAt: 'desc' }, { nivelRiesgo: 'desc' }] }),
      this.prisma.alerta.count({ where }),
    ]);
    return pagina(filas.map(aAlerta), total, page, limit);
  }

  async crear(datos: Omit<Alerta, 'id' | 'createdAt'>): Promise<Alerta> {
    const { factores, logica, ...resto } = datos;
    try {
      const a = await this.prisma.alerta.create({
        data: { ...resto, factoresJson: factores as unknown as Prisma.InputJsonValue, logicaJson: logica as unknown as Prisma.InputJsonValue },
      });
      return aAlerta(a);
    } catch (e) {
      traducirError(e, 'el estudiante');
    }
  }

  async cambiarEstado(id: string, estado: EstadoAlerta): Promise<Alerta> {
    try {
      return aAlerta(await this.prisma.alerta.update({ where: { id }, data: { estado } }));
    } catch (e) {
      traducirError(e, 'la alerta');
    }
  }
}

@Injectable()
export class IntervencionesPrismaRepositorio implements RepositorioIntervenciones {
  constructor(private readonly prisma: PrismaServicio) {}

  async obtener(id: string): Promise<Intervencion | null> {
    const i = await this.prisma.intervencion.findUnique({ where: { id } });
    return i ? aIntervencion(i) : null;
  }

  async listar(filtro: FiltroPaginado & { tutorId?: string; estudianteId?: string; estado?: Intervencion['estado'] }): Promise<Pagina<Intervencion>> {
    const { page, limit, skip, take } = paginar(filtro);
    const texto = textoBusqueda(filtro.search);
    const where: Prisma.IntervencionWhereInput = {
      tutorId: filtro.tutorId,
      estudianteId: filtro.estudianteId,
      estado: filtro.estado,
      ...(texto && {
        OR: [
          { nota: insensible(texto) },
          { estudiante: { OR: [{ nombres: insensible(texto) }, { apellidos: insensible(texto) }] } },
        ],
      }),
    };
    const [filas, total] = await this.prisma.$transaction([
      this.prisma.intervencion.findMany({ where, skip, take, orderBy: [{ fecha: 'desc' }, { createdAt: 'desc' }] }),
      this.prisma.intervencion.count({ where }),
    ]);
    return pagina(filas.map(aIntervencion), total, page, limit);
  }

  async crear(datos: Omit<Intervencion, 'id' | 'createdAt' | 'updatedAt'>): Promise<Intervencion> {
    try {
      return aIntervencion(await this.prisma.intervencion.create({ data: datos }));
    } catch (e) {
      traducirError(e, 'el estudiante o la alerta');
    }
  }

  async actualizar(id: string, cambios: Partial<Omit<Intervencion, 'id' | 'createdAt'>>): Promise<Intervencion> {
    const data = { ...cambios };
    delete data.updatedAt;
    try {
      return aIntervencion(await this.prisma.intervencion.update({ where: { id }, data }));
    } catch (e) {
      traducirError(e, 'la intervención');
    }
  }
}

/** RF4 — solo inserción: no expone actualizar ni borrar (y un trigger lo impide en la base). */
@Injectable()
export class BitacoraPrismaRepositorio implements RepositorioBitacora {
  constructor(private readonly prisma: PrismaServicio) {}

  async registrar(entrada: Omit<EntradaBitacora, 'id' | 'createdAt'>): Promise<EntradaBitacora> {
    const { detalle, ...resto } = entrada;
    const b = await this.prisma.bitacoraActividad.create({ data: { ...resto, detalleJson: json(detalle) } });
    return aEntradaBitacora(b);
  }

  async listar(filtro: FiltroPaginado & { usuarioId?: string; estudianteId?: string; accion?: string }): Promise<Pagina<EntradaBitacora>> {
    const { page, limit, skip, take } = paginar(filtro);
    const texto = textoBusqueda(filtro.search);
    const where: Prisma.BitacoraActividadWhereInput = {
      usuarioId: filtro.usuarioId,
      estudianteId: filtro.estudianteId,
      AND: [{ accion: filtro.accion }, ...(texto ? [{ accion: insensible(texto) }] : [])],
    };
    const [filas, total] = await this.prisma.$transaction([
      this.prisma.bitacoraActividad.findMany({ where, skip, take, orderBy: { createdAt: 'desc' } }),
      this.prisma.bitacoraActividad.count({ where }),
    ]);
    return pagina(filas.map(aEntradaBitacora), total, page, limit);
  }
}
