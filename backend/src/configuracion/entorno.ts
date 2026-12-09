/**
 * Variables de entorno (agente 05). Se validan al arrancar: si falta algo obligatorio
 * la API no levanta y dice qué falta. Ningún secreto vive en el código: ver `.env.example`.
 */
export interface Entorno {
  NODE_ENV: 'development' | 'production' | 'test';
  PORT: number;
  /** Orígenes permitidos por CORS, separados por coma. */
  FRONTEND_URL: string;
  DATABASE_URL?: string;
  JWT_SECRET?: string;
  JWT_EXPIRA_SEGUNDOS: number;
  LIMITE_PETICIONES_POR_MINUTO: number;
  LIMITE_LOGIN_POR_MINUTO: number;
}

function entero(valor: unknown, defecto: number, nombre: string): number {
  if (valor === undefined || valor === '') return defecto;
  const n = Number(valor);
  if (!Number.isInteger(n) || n <= 0) throw new Error(`${nombre} debe ser un entero positivo`);
  return n;
}

export function validarEntorno(crudo: Record<string, unknown>): Entorno {
  const NODE_ENV = (crudo.NODE_ENV as Entorno['NODE_ENV']) ?? 'development';
  const entorno: Entorno = {
    NODE_ENV,
    PORT: entero(crudo.PORT, 3000, 'PORT'),
    FRONTEND_URL: String(crudo.FRONTEND_URL ?? 'http://localhost:5173'),
    DATABASE_URL: crudo.DATABASE_URL ? String(crudo.DATABASE_URL) : undefined,
    JWT_SECRET: crudo.JWT_SECRET ? String(crudo.JWT_SECRET) : undefined,
    JWT_EXPIRA_SEGUNDOS: entero(crudo.JWT_EXPIRA_SEGUNDOS, 8 * 60 * 60, 'JWT_EXPIRA_SEGUNDOS'),
    LIMITE_PETICIONES_POR_MINUTO: entero(crudo.LIMITE_PETICIONES_POR_MINUTO, 120, 'LIMITE_PETICIONES_POR_MINUTO'),
    LIMITE_LOGIN_POR_MINUTO: entero(crudo.LIMITE_LOGIN_POR_MINUTO, 5, 'LIMITE_LOGIN_POR_MINUTO'),
  };
  if (NODE_ENV === 'production') {
    const faltan = (['DATABASE_URL', 'JWT_SECRET'] as const).filter((k) => !entorno[k]);
    if (faltan.length) throw new Error(`Faltan variables de entorno: ${faltan.join(', ')}`);
    if ((entorno.JWT_SECRET ?? '').length < 32) throw new Error('JWT_SECRET debe tener al menos 32 caracteres');
  }
  return entorno;
}

export function origenesPermitidos(frontendUrl: string): string[] {
  return frontendUrl
    .split(',')
    .map((o) => o.trim().replace(/\/$/, ''))
    .filter(Boolean);
}
