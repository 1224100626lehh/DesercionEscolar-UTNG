import { Global, Module } from '@nestjs/common';
import {
  REPOSITORIO_ALERTAS,
  REPOSITORIO_BITACORA,
  REPOSITORIO_ESTUDIANTES,
  REPOSITORIO_INTERVENCIONES,
  REPOSITORIO_REGISTROS,
  REPOSITORIO_SESIONES,
  REPOSITORIO_USUARIOS,
  SONDA_BASE_DATOS,
} from '../../compartido/dominio/tokens';
import { PrismaServicio } from './prisma.servicio';
import {
  AlertasPrismaRepositorio,
  BitacoraPrismaRepositorio,
  EstudiantesPrismaRepositorio,
  IntervencionesPrismaRepositorio,
  RegistrosPrismaRepositorio,
  SesionesPrismaRepositorio,
  UsuariosPrismaRepositorio,
} from './repositorios-prisma';
import { SondaPrisma } from './sonda-prisma';

/**
 * Global (agente 03a): cualquier módulo pide `@Inject(REPOSITORIO_*)` sin importarlo.
 * Cambiar Prisma por otra cosa = cambiar las clases de esta lista, nunca un servicio.
 */
@Global()
@Module({
  providers: [
    PrismaServicio,
    { provide: REPOSITORIO_USUARIOS, useClass: UsuariosPrismaRepositorio },
    { provide: REPOSITORIO_SESIONES, useClass: SesionesPrismaRepositorio },
    { provide: REPOSITORIO_ESTUDIANTES, useClass: EstudiantesPrismaRepositorio },
    { provide: REPOSITORIO_REGISTROS, useClass: RegistrosPrismaRepositorio },
    { provide: REPOSITORIO_ALERTAS, useClass: AlertasPrismaRepositorio },
    { provide: REPOSITORIO_INTERVENCIONES, useClass: IntervencionesPrismaRepositorio },
    { provide: REPOSITORIO_BITACORA, useClass: BitacoraPrismaRepositorio },
    { provide: SONDA_BASE_DATOS, useClass: SondaPrisma },
  ],
  exports: [
    PrismaServicio,
    REPOSITORIO_USUARIOS,
    REPOSITORIO_SESIONES,
    REPOSITORIO_ESTUDIANTES,
    REPOSITORIO_REGISTROS,
    REPOSITORIO_ALERTAS,
    REPOSITORIO_INTERVENCIONES,
    REPOSITORIO_BITACORA,
    SONDA_BASE_DATOS,
  ],
})
export class PrismaModule {}
