import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { FiltroErrores } from './compartido/infraestructura/filtro-errores';
import { validarEntorno, type Entorno } from './configuracion/entorno';
import { MotorModule } from './modulos/motor/motor.module';
import { PrismaModule } from './modulos/prisma/prisma.module';
import { SaludModule } from './modulos/salud/salud.module';

/**
 * Módulo raíz (agente 05 — integración). Aquí se ENSAMBLAN los módulos; no hay lógica.
 *
 * Para integrar un módulo nuevo:
 *   1. Impórtalo en `imports` en el orden indicado.
 *   2. Si trae un guard global (03b), regístralo en `providers` con APP_GUARD
 *      DESPUÉS del ThrottlerGuard (el orden de registro es el orden de ejecución).
 */
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, cache: true, validate: validarEntorno }),
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Entorno, true>) => [
        { name: 'general', ttl: 60_000, limit: config.get('LIMITE_PETICIONES_POR_MINUTO', { infer: true }) },
      ],
    }),

    // Infraestructura transversal
    MotorModule, // MOTOR_RIESGO (05)
    PrismaModule, // 03a — REPOSITORIO_* y SONDA_BASE_DATOS
    // AuthModule,           // 03b — /api/auth, SERVICIO_HASH, SERVICIO_TOKEN, guards

    // Módulos de negocio (04)
    // EstudiantesModule, AlertasModule, IntervencionesModule, TutoresModule, BitacoraModule,

    SaludModule, // /api/salud y /api/reglas (05)
  ],
  providers: [
    { provide: APP_FILTER, useClass: FiltroErrores },
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    // { provide: APP_GUARD, useClass: JwtAuthGuard }, // 03b — rutas privadas por defecto, @Public() para excepciones
    // { provide: APP_GUARD, useClass: RolesGuard },   // 03b
  ],
})
export class AppModule {}
