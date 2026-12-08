/** Error general de negocio. Todas las capas superiores lo reconocen. */
export class ErrorNegocio extends Error {
  readonly codigo: string
  constructor(mensaje: string, codigo = 'ERROR_NEGOCIO') {
    super(mensaje)
    this.name = 'ErrorNegocio'
    this.codigo = codigo
  }
}

/** Uno o más campos no pasaron la validación. `campos` trae un mensaje por campo. */
export class ErrorValidacion extends ErrorNegocio {
  readonly campos: Record<string, string>
  constructor(campos: Record<string, string>) {
    super('Revisa los campos marcados.', 'VALIDACION')
    this.name = 'ErrorValidacion'
    this.campos = campos
  }
}

export class ErrorNoEncontrado extends ErrorNegocio {
  constructor(recurso: string) {
    super(`No se encontró ${recurso}.`, 'NO_ENCONTRADO')
    this.name = 'ErrorNoEncontrado'
  }
}

/** RNF1: un tutor intentó ver datos de un estudiante que no tiene asignado. */
export class ErrorAcceso extends ErrorNegocio {
  constructor(mensaje = 'No tienes permiso para ver esta información.') {
    super(mensaje, 'ACCESO_DENEGADO')
    this.name = 'ErrorAcceso'
  }
}

export class ErrorCredenciales extends ErrorNegocio {
  constructor() {
    super('Correo o contraseña incorrectos.', 'CREDENCIALES')
    this.name = 'ErrorCredenciales'
  }
}
