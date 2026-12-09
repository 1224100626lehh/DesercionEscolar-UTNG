import type {
  Alerta,
  EntradaBitacora,
  EstadoAlerta,
  Estudiante,
  EvaluacionLogica,
  Factor,
  Intervencion,
  Pagina,
  RegistroSemanal,
  Sesion,
  Usuario,
  UsuarioConCredencial,
} from './entidades';
import type { NivelRiesgo } from './reglas-porcentuales';

/**
 * PUERTOS (contratos). El dominio y los casos de uso dependen de estas interfaces;
 * la infraestructura (Prisma, bcrypt, JWT…) las implementa.
 * Se inyectan con los tokens de `tokens.ts`, nunca con la clase concreta.
 */

export interface FiltroPaginado {
  page?: number;
  limit?: number;
  search?: string;
}

// ---------- Repositorios (los implementa 03a con Prisma) ----------

export interface RepositorioUsuarios {
  buscarPorCorreo(correo: string): Promise<UsuarioConCredencial | null>;
  obtener(id: string): Promise<Usuario | null>;
  listar(filtro: FiltroPaginado & { rol?: Usuario['rol']; activo?: boolean }): Promise<Pagina<Usuario>>;
  crear(datos: Omit<UsuarioConCredencial, 'id' | 'createdAt' | 'updatedAt'>): Promise<Usuario>;
  actualizar(id: string, cambios: Partial<Omit<UsuarioConCredencial, 'id' | 'createdAt'>>): Promise<Usuario>;
}

export interface RepositorioSesiones {
  crear(datos: Omit<Sesion, 'id' | 'creadaEn' | 'revocada'>): Promise<Sesion>;
  buscarVigente(id: string): Promise<Sesion | null>;
  revocar(id: string): Promise<void>;
}

export interface RepositorioEstudiantes {
  obtener(id: string): Promise<Estudiante | null>;
  listar(filtro: FiltroPaginado & { tutorId?: string; cuatrimestre?: number; activo?: boolean }): Promise<Pagina<Estudiante>>;
  existeNumeroControl(numeroControl: string, excluirId?: string): Promise<boolean>;
  existeCorreo(correo: string, excluirId?: string): Promise<boolean>;
  crear(datos: Omit<Estudiante, 'id' | 'createdAt' | 'updatedAt' | 'activo'>): Promise<Estudiante>;
  actualizar(id: string, cambios: Partial<Omit<Estudiante, 'id' | 'numeroControl' | 'createdAt'>>): Promise<Estudiante>;
}

export interface RepositorioRegistros {
  listarPorEstudiante(estudianteId: string): Promise<RegistroSemanal[]>;
  /** Crea o reemplaza la semana (único por estudiante + semana). */
  guardar(datos: Omit<RegistroSemanal, 'id' | 'updatedAt'>): Promise<RegistroSemanal>;
}

export interface RepositorioAlertas {
  obtener(id: string): Promise<Alerta | null>;
  listar(
    filtro: FiltroPaginado & { tutorId?: string; estado?: EstadoAlerta; nivelRiesgo?: NivelRiesgo; semana?: number },
  ): Promise<Pagina<Alerta>>;
  crear(datos: Omit<Alerta, 'id' | 'createdAt'>): Promise<Alerta>;
  cambiarEstado(id: string, estado: EstadoAlerta): Promise<Alerta>;
}

export interface RepositorioIntervenciones {
  obtener(id: string): Promise<Intervencion | null>;
  listar(filtro: FiltroPaginado & { tutorId?: string; estudianteId?: string; estado?: Intervencion['estado'] }): Promise<Pagina<Intervencion>>;
  crear(datos: Omit<Intervencion, 'id' | 'createdAt' | 'updatedAt'>): Promise<Intervencion>;
  actualizar(id: string, cambios: Partial<Omit<Intervencion, 'id' | 'createdAt'>>): Promise<Intervencion>;
}

export interface RepositorioBitacora {
  registrar(entrada: Omit<EntradaBitacora, 'id' | 'createdAt'>): Promise<EntradaBitacora>;
  listar(filtro: FiltroPaginado & { usuarioId?: string; estudianteId?: string; accion?: string }): Promise<Pagina<EntradaBitacora>>;
}

// ---------- Servicios ----------

/** Variables que recibe el Motor IA. Null = sin dato (nunca se toma como 0 %). */
export interface EntradaMotor {
  asistenciaPct: number;
  entregasPct: number;
  promedioPct: number;
  parcialesReprobados: number | null;
  semanasSinEntregar: number | null;
}

export interface ResultadoRiesgo {
  porcentajeGlobal: number;
  nivelRiesgo: NivelRiesgo;
  derechoEvaluacion: boolean;
  logica: EvaluacionLogica;
  generaAlerta: boolean;
  factores: Factor[];
  versionModelo: string;
}

/** Motor IA (lo implementa 05 en `modulos/motor`). */
export interface MotorRiesgo {
  evaluar(entrada: EntradaMotor): ResultadoRiesgo;
}

/** bcrypt / argon2 (03b). */
export interface ServicioHash {
  cifrar(texto: string): Promise<string>;
  comparar(texto: string, hash: string): Promise<boolean>;
}

/** JWT (03b). */
export interface ServicioToken {
  firmar(payload: { sub: string; rol: Usuario['rol']; sid: string }, expiraEnSegundos: number): Promise<string>;
  verificar(token: string): Promise<{ sub: string; rol: Usuario['rol']; sid: string }>;
}

/** Salud de la base de datos (03a); /api/salud la consulta. */
export interface SondaBaseDatos {
  verificar(): Promise<'ok' | 'sin_conexion' | 'no_configurada'>;
}

export interface Reloj {
  ahora(): Date;
}
