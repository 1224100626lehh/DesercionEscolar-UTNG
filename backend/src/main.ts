import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';
import { origenesPermitidos, type Entorno } from './configuracion/entorno';

/**
 * Arranque de la API (agente 05 — integración):
 * prefijo /api · CORS solo para el frontend · cabeceras de seguridad · límite de cuerpo ·
 * Swagger en /api/docs · apagado ordenado (cierra Prisma).
 */
async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bodyParser: false });
  const config = app.get<ConfigService<Entorno, true>>(ConfigService);

  app.setGlobalPrefix('api');
  app.useBodyParser('json', { limit: '100kb' });
  app.use(helmet());
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  const origenes = origenesPermitidos(config.get('FRONTEND_URL', { infer: true }));
  app.enableCors({
    origin: origenes,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    maxAge: 600,
  });

  const documento = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle('API · Alerta Temprana de Deserción Escolar (Caso C)')
      .setDescription(
        'Todos los valores se expresan en porcentaje (0 %–100 %). Fuera de riesgo 80–100 %, ' +
          'riesgo medio 60–79 %, riesgo alto 0–59 %; < 85 % de asistencia = sin derecho a evaluación. ' +
          'Errores: { estado, codigo, mensaje, errores? }.',
      )
      .setVersion('0.1.0')
      .addBearerAuth()
      .build(),
  );
  SwaggerModule.setup('api/docs', app, documento, { jsonDocumentUrl: 'api/docs-json' });

  app.enableShutdownHooks();

  const puerto = config.get('PORT', { infer: true });
  await app.listen(puerto);
  const logger = new Logger('Arranque');
  logger.log(`API lista en http://localhost:${puerto}/api`);
  logger.log(`Documentación en http://localhost:${puerto}/api/docs`);
  logger.log(`CORS permitido para: ${origenes.join(', ')}`);
}

void bootstrap();
