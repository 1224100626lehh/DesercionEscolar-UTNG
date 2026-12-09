import { Injectable, Logger, type OnModuleDestroy, type OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import type { Entorno } from '../../configuracion/entorno';
import { PrismaClient } from '../../generated/prisma/client';

/**
 * Cliente de Prisma para NestJS (agente 03a). Prisma 7 se conecta con el adaptador de `pg`.
 * Si `DATABASE_URL` falta o la base no responde, la API arranca igual y `/api/salud`
 * lo informa (`no_configurada` / `sin_conexion`) en vez de caerse.
 */
@Injectable()
export class PrismaServicio extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaServicio.name);
  readonly configurada: boolean;

  constructor(config: ConfigService<Entorno, true>) {
    const url = config.get('DATABASE_URL', { infer: true });
    super({ adapter: new PrismaPg({ connectionString: url }) });
    this.configurada = Boolean(url);
  }

  async onModuleInit(): Promise<void> {
    if (!this.configurada) {
      this.logger.warn('DATABASE_URL no está definida: la API arranca sin base de datos.');
      return;
    }
    try {
      await this.$connect();
      this.logger.log('Conectado a PostgreSQL.');
    } catch (error) {
      this.logger.error(`No se pudo conectar a PostgreSQL: ${(error as Error).message}`);
    }
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
