/**
 * Errores de negocio. El dominio NUNCA lanza excepciones HTTP:
 * el filtro global (`infraestructura/filtro-errores.ts`) las traduce a códigos y mensajes exactos.
 */
export class ErrorNegocio extends Error {
  constructor(
    mensaje: string,
    readonly codigo: string = 'ERROR_NEGOCIO',
  ) {
    super(mensaje);
    this.name = new.target.name;
  }
}

/** 400 — uno o más campos inválidos; `errores` trae un mensaje por campo. */
export class ErrorValidacion extends ErrorNegocio {
  constructor(readonly errores: Record<string, string>) {
    super('Revisa los campos marcados', 'VALIDACION');
  }
}

/** 409 — un valor único ya existe (número de control, correo). */
export class ErrorConflicto extends ErrorNegocio {
  constructor(readonly errores: Record<string, string>) {
    super('Ya existe un registro con esos datos', 'CONFLICTO');
  }
}

/** 401 — correo inexistente, contraseña errónea o usuario inactivo. */
export class ErrorCredenciales extends ErrorNegocio {
  constructor() {
    super('Correo o contraseña incorrectos', 'CREDENCIALES');
  }
}

/** 401 — token expirado, malformado o sesión revocada. */
export class ErrorSesion extends ErrorNegocio {
  constructor() {
    super('Tu sesión ha caducado. Inicia sesión nuevamente', 'SESION');
  }
}

/** 403 — rol no autorizado o estudiante de otro tutor (RNF1). */
export class ErrorAcceso extends ErrorNegocio {
  constructor() {
    super('No tienes acceso a esta información', 'ACCESO_DENEGADO');
  }
}

/** 404 — recurso inexistente o inactivo. */
export class ErrorNoEncontrado extends ErrorNegocio {
  constructor(recurso = 'el recurso') {
    super(`No se encontró ${recurso}`, 'NO_ENCONTRADO');
  }
}

/** 429 — demasiados intentos. */
export class ErrorDemasiadosIntentos extends ErrorNegocio {
  constructor() {
    super('Demasiados intentos fallidos. Intenta de nuevo en unos minutos', 'DEMASIADOS_INTENTOS');
  }
}
