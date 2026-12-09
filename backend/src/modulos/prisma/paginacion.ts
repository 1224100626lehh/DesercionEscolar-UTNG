import type { Pagina } from '../../compartido/dominio/entidades';
import type { FiltroPaginado } from '../../compartido/dominio/puertos';

export const LIMITE_POR_DEFECTO = 10;
export const LIMITE_MAXIMO = 100;

/** Normaliza page/limit (page ≥ 1, 1 ≤ limit ≤ 100) y calcula skip/take para Prisma. */
export function paginar(filtro: FiltroPaginado): { page: number; limit: number; skip: number; take: number } {
  const page = Number.isInteger(filtro.page) && (filtro.page as number) > 0 ? (filtro.page as number) : 1;
  const crudo = Number.isInteger(filtro.limit) && (filtro.limit as number) > 0 ? (filtro.limit as number) : LIMITE_POR_DEFECTO;
  const limit = Math.min(crudo, LIMITE_MAXIMO);
  return { page, limit, skip: (page - 1) * limit, take: limit };
}

export function pagina<T>(items: T[], total: number, page: number, limit: number): Pagina<T> {
  return { items, total, page, totalPages: Math.max(1, Math.ceil(total / limit)) };
}

/** Texto de búsqueda limpio o undefined. */
export function textoBusqueda(search?: string): string | undefined {
  const t = search?.trim();
  return t ? t : undefined;
}
