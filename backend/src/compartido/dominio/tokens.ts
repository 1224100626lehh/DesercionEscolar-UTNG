/**
 * Convención de inyección de dependencias:
 * - Cada puerto tiene un token (Symbol). Los servicios piden el TOKEN, no la clase:
 *     constructor(@Inject(REPOSITORIO_ESTUDIANTES) private readonly estudiantes: RepositorioEstudiantes) {}
 * - El módulo dueño de la implementación la registra y la exporta:
 *     { provide: REPOSITORIO_ESTUDIANTES, useClass: EstudiantesPrismaRepositorio }
 * - Cambiar Prisma por otra cosa = cambiar una línea del módulo, nunca un servicio.
 */
export const REPOSITORIO_USUARIOS = Symbol('RepositorioUsuarios');
export const REPOSITORIO_SESIONES = Symbol('RepositorioSesiones');
export const REPOSITORIO_ESTUDIANTES = Symbol('RepositorioEstudiantes');
export const REPOSITORIO_REGISTROS = Symbol('RepositorioRegistros');
export const REPOSITORIO_ALERTAS = Symbol('RepositorioAlertas');
export const REPOSITORIO_INTERVENCIONES = Symbol('RepositorioIntervenciones');
export const REPOSITORIO_BITACORA = Symbol('RepositorioBitacora');

export const MOTOR_RIESGO = Symbol('MotorRiesgo');
export const SERVICIO_HASH = Symbol('ServicioHash');
export const SERVICIO_TOKEN = Symbol('ServicioToken');
export const SONDA_BASE_DATOS = Symbol('SondaBaseDatos');
export const RELOJ = Symbol('Reloj');
