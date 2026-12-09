import 'dotenv/config';
import { defineConfig } from 'prisma/config';

/**
 * Configuración de Prisma 7 (agente 03a): esquema, migraciones, semilla y conexión.
 * DATABASE_URL es opcional aquí para que `npm install` (prisma generate) funcione aunque
 * todavía no exista `.env`; migrate y seed sí la necesitan y avisan si falta.
 */
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  ...(process.env.DATABASE_URL && { datasource: { url: process.env.DATABASE_URL } }),
});
