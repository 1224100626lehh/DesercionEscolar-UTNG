import { Injectable } from '@nestjs/common';
import type { SondaBaseDatos } from '../../compartido/dominio/puertos';
import { PrismaServicio } from './prisma.servicio';

/** SONDA_BASE_DATOS: un `SELECT 1` para que `/api/salud` informe el estado de la base. */
@Injectable()
export class SondaPrisma implements SondaBaseDatos {
  constructor(private readonly prisma: PrismaServicio) {}

  async verificar(): Promise<'ok' | 'sin_conexion' | 'no_configurada'> {
    if (!this.prisma.configurada) return 'no_configurada';
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return 'ok';
    } catch {
      return 'sin_conexion';
    }
  }
}
