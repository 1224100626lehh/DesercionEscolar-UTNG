import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import type { Request, Response } from 'express';
import {
  ErrorAcceso,
  ErrorConflicto,
  ErrorCredenciales,
  ErrorDemasiadosIntentos,
  ErrorNegocio,
  ErrorNoEncontrado,
  ErrorSesion,
  ErrorValidacion,
} from '../dominio/errores';

/**
 * Formato único de error de toda la API:
 *   { estado, codigo, mensaje, errores?, ruta, fecha }
 * `errores` solo aparece en 400/409 y trae un mensaje por campo.
 */
export interface CuerpoError {
  estado: number;
  codigo: string;
  mensaje: string;
  errores?: Record<string, string>;
  ruta: string;
  fecha: string;
}

const MENSAJE_500 = 'Algo salió mal, intenta más tarde';

/** Traduce errores de negocio → HTTP. Única regla de mapeo de la API. */
export function traducirError(error: unknown): Omit<CuerpoError, 'ruta' | 'fecha'> {
  if (error instanceof ErrorValidacion)
    return { estado: 400, codigo: error.codigo, mensaje: error.message, errores: error.errores };
  if (error instanceof ErrorConflicto)
    return { estado: 409, codigo: error.codigo, mensaje: error.message, errores: error.errores };
  if (error instanceof ErrorCredenciales || error instanceof ErrorSesion)
    return { estado: 401, codigo: error.codigo, mensaje: error.message };
  if (error instanceof ErrorAcceso) return { estado: 403, codigo: error.codigo, mensaje: error.message };
  if (error instanceof ErrorNoEncontrado) return { estado: 404, codigo: error.codigo, mensaje: error.message };
  if (error instanceof ErrorDemasiadosIntentos) return { estado: 429, codigo: error.codigo, mensaje: error.message };
  if (error instanceof ErrorNegocio) return { estado: 422, codigo: error.codigo, mensaje: error.message };

  if (error instanceof HttpException) {
    const estado = error.getStatus();
    const cuerpo = error.getResponse();
    // Límite general de peticiones (el bloqueo del login usa ErrorDemasiadosIntentos, agente 03b).
    if (estado === HttpStatus.TOO_MANY_REQUESTS)
      return { estado, codigo: 'LIMITE_PETICIONES', mensaje: 'Demasiadas peticiones. Intenta de nuevo en un minuto' };
    if (estado === HttpStatus.UNAUTHORIZED) return traducirError(new ErrorSesion());
    if (estado === HttpStatus.FORBIDDEN) return traducirError(new ErrorAcceso());
    if (estado === HttpStatus.NOT_FOUND) return { estado, codigo: 'NO_ENCONTRADO', mensaje: 'Ruta no encontrada' };
    if (estado === HttpStatus.PAYLOAD_TOO_LARGE)
      return { estado, codigo: 'CUERPO_DEMASIADO_GRANDE', mensaje: 'La petición es demasiado grande' };
    if (estado >= 500) return { estado, codigo: 'ERROR_SERVIDOR', mensaje: MENSAJE_500 };
    const causa = (error.cause as { type?: string } | undefined)?.type;
    if (causa === 'entity.parse.failed')
      return { estado: 400, codigo: 'JSON_INVALIDO', mensaje: 'El cuerpo de la petición no es JSON válido' };
    const mensaje = typeof cuerpo === 'string' ? cuerpo : ((cuerpo as { message?: unknown }).message ?? error.message);
    return { estado, codigo: 'PETICION_INVALIDA', mensaje: Array.isArray(mensaje) ? mensaje.join('. ') : String(mensaje) };
  }

  // body-parser: JSON mal formado o demasiado grande
  const tipo = (error as { type?: string })?.type;
  if (tipo === 'entity.parse.failed') return { estado: 400, codigo: 'JSON_INVALIDO', mensaje: 'El cuerpo de la petición no es JSON válido' };
  if (tipo === 'entity.too.large') return { estado: 413, codigo: 'CUERPO_DEMASIADO_GRANDE', mensaje: 'La petición es demasiado grande' };

  return { estado: 500, codigo: 'ERROR_SERVIDOR', mensaje: MENSAJE_500 };
}

@Catch()
export class FiltroErrores implements ExceptionFilter {
  private readonly logger = new Logger('API');

  catch(error: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const respuesta = http.getResponse<Response>();
    const peticion = http.getRequest<Request>();
    const traducido = traducirError(error);

    // Nunca se registran cuerpos ni datos de estudiantes; solo ruta y tipo de error.
    if (traducido.estado >= 500) this.logger.error(`${peticion.method} ${peticion.originalUrl}`, (error as Error)?.stack);

    const cuerpo: CuerpoError = { ...traducido, ruta: peticion.originalUrl, fecha: new Date().toISOString() };
    respuesta.status(traducido.estado).json(cuerpo);
  }
}
