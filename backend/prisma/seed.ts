/**
 * Semilla de desarrollo (agente 03a). Idempotente: se puede correr varias veces sin duplicar.
 * - Usuarios, estudiantes y registros: upsert por sus claves únicas.
 * - Alertas y bitácora: ids deterministas + createMany({ skipDuplicates }) (la bitácora es solo inserción).
 * Uso: npx prisma db seed
 */
import 'dotenv/config';
import { createHash } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import bcrypt from 'bcryptjs';
import type { RegistroSemanal } from '../src/compartido/dominio/entidades';
import { UMBRAL_DERECHO_EVALUACION } from '../src/compartido/dominio/reglas-porcentuales';
import { PrismaClient, type Prisma } from '../src/generated/prisma/client';
import { MotorRiesgoServicio } from '../src/modulos/motor/motor-riesgo.servicio';

const url = process.env.DATABASE_URL;
if (!url) throw new Error('Falta DATABASE_URL (copia .env.example como .env)');
const password = process.env.SEMILLA_PASSWORD;
if (!password) throw new Error('Falta SEMILLA_PASSWORD en .env');

const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
const motor = new MotorRiesgoServicio();

/** UUID estable a partir de un texto, para que cada corrida produzca los mismos ids. */
function uuid(texto: string): string {
  const h = createHash('sha1').update(`utng-caso-c:${texto}`).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-${((parseInt(h[16], 16) & 0x3) | 0x8).toString(16)}${h.slice(17, 20)}-${h.slice(20, 32)}`;
}

// ---------- Usuarios (los mismos de la demo del frontend) ----------
const USUARIOS = [
  { clave: 'laura', nombre: 'Laura', apellidos: 'Ramírez', correo: 'laura.ramirez@utng.edu.mx', rol: 'TUTOR' },
  { clave: 'carlos', nombre: 'Carlos', apellidos: 'Mendoza', correo: 'carlos.mendoza@utng.edu.mx', rol: 'TUTOR' },
  { clave: 'coordinacion', nombre: 'Patricia', apellidos: 'Vega', correo: 'coordinacion@utng.edu.mx', rol: 'COORDINADOR' },
] as const;

// ---------- Estudiantes ----------
type Perfil = [asistencia: number, entregas: number, promedio: number, reprobados: number, sinEntregar: number];

/** Perfiles de 3 semanas (los mismos del frontend; sin datos de origen socioeconómico). */
const PERFILES: Perfil[][] = [
  [[100, 100, 92, 0, 0], [96, 95, 90, 0, 0], [95, 92, 88, 0, 0]], // estable
  [[90, 80, 75, 0, 0], [78, 60, 65, 1, 1], [68, 45, 58, 2, 2]], // en descenso
  [[85, 90, 80, 0, 0], [88, 92, 84, 0, 0], [90, 95, 86, 0, 0]], // mejora
  [[70, 50, 60, 1, 1], [62, 30, 52, 2, 2], [55, 10, 45, 2, 3]], // riesgo alto
  [[100, 70, 70, 0, 0], [95, 66, 72, 0, 1], [92, 60, 74, 1, 1]], // medio por entregas
  [[80, 85, 78, 0, 0], [82, 88, 80, 0, 0], [84, 90, 82, 0, 0]], // límite del 85 %
];

const GRUPO_DEMO = [
  ['Andrea', 'Luna Torres', 1, 'GTI111', 'laura'],
  ['Bruno', 'Castillo Ruiz', 1, 'GTI111', 'laura'],
  ['Camila', 'Ortega Ríos', 1, 'GTI111', 'laura'],
  ['Diego', 'Navarro Sol', 2, 'GTI121', 'laura'],
  ['Elena', 'Paredes Gil', 2, 'GTI121', 'laura'],
  ['Fernando', 'Rojas Lara', 3, 'GTI131', 'laura'],
  ['Gabriela', 'Silva Mora', 1, 'GTI112', 'carlos'],
  ['Héctor', 'Campos Vela', 1, 'GTI112', 'carlos'],
  ['Irene', 'Fuentes Paz', 2, 'GTI122', 'carlos'],
  ['Jorge', 'Medina Cruz', 2, 'GTI122', 'carlos'],
  ['Karla', 'Ibarra León', 3, 'GTI132', 'carlos'],
  ['Luis', 'Aguilar Ponce', 3, 'GTI132', 'carlos'],
] as const;

/**
 * Casos límite para QA (grupo QA1, tutor A). Asistencia, entregas y promedio iguales,
 * así el porcentaje global es exactamente ese valor. `null` = sin registros.
 */
const LIMITES: { nombres: string; valor: number | null; semana: number }[] = [
  { nombres: 'Caso 100', valor: 100, semana: 1 },
  { nombres: 'Caso 85', valor: 85, semana: 2 },
  { nombres: 'Caso 84', valor: 84, semana: 3 },
  { nombres: 'Caso 80', valor: 80, semana: 4 },
  { nombres: 'Caso 79', valor: 79, semana: 5 },
  { nombres: 'Caso 60', valor: 60, semana: 6 },
  { nombres: 'Caso 59', valor: 59, semana: 1 },
  { nombres: 'Caso 0', valor: 0, semana: 2 },
  { nombres: 'Sin registros', valor: null, semana: 0 },
];

interface EstudianteSemilla {
  id: string;
  tutor: string;
  nombres: string;
  apellidos: string;
  numeroControl: string;
  cuatrimestre: number;
  grupo: string;
  semanas: { semana: number; perfil: Perfil | null }[];
}

const ESTUDIANTES: EstudianteSemilla[] = [
  ...GRUPO_DEMO.map(([nombres, apellidos, cuatrimestre, grupo, tutor], i) => {
    const numeroControl = `12241${String(i + 1).padStart(5, '0')}`;
    return {
      id: uuid(`estudiante:${numeroControl}`),
      tutor,
      nombres,
      apellidos,
      numeroControl,
      cuatrimestre,
      grupo,
      semanas: PERFILES[i % PERFILES.length].map((perfil, s) => ({ semana: s + 1, perfil })),
    };
  }),
  ...LIMITES.map(({ nombres, valor, semana }, i) => {
    const numeroControl = `12249${String(i + 1).padStart(5, '0')}`;
    return {
      id: uuid(`estudiante:${numeroControl}`),
      tutor: 'laura',
      nombres,
      apellidos: 'Prueba QA',
      numeroControl,
      cuatrimestre: 1,
      grupo: 'QA1',
      semanas: valor === null ? [] : [{ semana, perfil: [valor, valor, valor, 0, 0] as Perfil }],
    };
  }),
];

/** Lunes de cada semana del cuatrimestre (septiembre de 2026). */
const fechaSemana = (semana: number) => new Date(Date.UTC(2026, 8, 7 + (semana - 1) * 7, 15));

async function main() {
  const passwordHash = await bcrypt.hash(password as string, 10);
  const ids: Record<string, string> = {};

  for (const u of USUARIOS) {
    const { clave, ...datos } = u;
    const fila = await prisma.usuario.upsert({
      where: { correo: datos.correo },
      create: { id: uuid(`usuario:${clave}`), ...datos, passwordHash },
      update: { nombre: datos.nombre, apellidos: datos.apellidos, rol: datos.rol, activo: true, passwordHash },
    });
    ids[clave] = fila.id;
  }

  const alertas: Prisma.AlertaCreateManyInput[] = [];
  const bitacora: Prisma.BitacoraActividadCreateManyInput[] = [];
  let registros = 0;

  for (const e of ESTUDIANTES) {
    const tutorId = ids[e.tutor];
    const datos = {
      tutorId,
      nombres: e.nombres,
      apellidos: e.apellidos,
      correoInstitucional: `${e.numeroControl}@utng.edu.mx`,
      cuatrimestre: e.cuatrimestre,
      grupo: e.grupo,
      activo: true,
    };
    await prisma.estudiante.upsert({
      where: { numeroControl: e.numeroControl },
      create: { id: e.id, numeroControl: e.numeroControl, ...datos },
      update: datos,
    });

    for (const { semana, perfil } of e.semanas) {
      if (!perfil) continue;
      const [asistenciaPct, entregasPct, promedioPct, parcialesReprobados, semanasSinEntregar] = perfil;
      const r = motor.evaluar({ asistenciaPct, entregasPct, promedioPct, parcialesReprobados, semanasSinEntregar });
      const valores: Omit<RegistroSemanal, 'id' | 'updatedAt' | 'estudianteId' | 'semana'> = {
        asistenciaPct,
        entregasPct,
        promedioPct,
        parcialesReprobados,
        semanasSinEntregar,
        porcentajeGlobal: r.porcentajeGlobal,
        nivelRiesgo: r.nivelRiesgo,
        derechoEvaluacion: r.derechoEvaluacion,
      };
      await prisma.registroSemanal.upsert({
        where: { estudianteId_semana: { estudianteId: e.id, semana } },
        create: { estudianteId: e.id, semana, ...valores },
        update: valores,
      });
      registros++;

      if (!r.generaAlerta) continue;
      const alertaId = uuid(`alerta:${e.numeroControl}:s${semana}`);
      const fecha = fechaSemana(semana);
      alertas.push({
        id: alertaId,
        estudianteId: e.id,
        tutorId,
        semana,
        nivelRiesgo: r.nivelRiesgo,
        porcentajeGlobal: r.porcentajeGlobal,
        factoresJson: r.factores as unknown as Prisma.InputJsonValue,
        logicaJson: r.logica as unknown as Prisma.InputJsonValue,
        versionModelo: r.versionModelo,
        sinDerechoEvaluacion: !r.derechoEvaluacion,
        createdAt: fecha,
      });
      bitacora.push({
        id: uuid(`bitacora:${alertaId}`),
        usuarioId: null, // la generó el Motor IA, no una persona
        estudianteId: e.id,
        accion: 'ALERTA_GENERADA',
        detalleJson: { alertaId, semana, asistenciaPct, entregasPct, promedioPct, porcentajeGlobal: r.porcentajeGlobal, nivelRiesgo: r.nivelRiesgo, logica: { ...r.logica } },
        umbralAplicado: UMBRAL_DERECHO_EVALUACION,
        versionModelo: r.versionModelo,
        createdAt: fecha,
      });
    }
  }

  const a = await prisma.alerta.createMany({ data: alertas, skipDuplicates: true });
  const b = await prisma.bitacoraActividad.createMany({ data: bitacora, skipDuplicates: true });

  console.log(
    `Semilla lista: ${USUARIOS.length} usuarios, ${ESTUDIANTES.length} estudiantes, ${registros} registros semanales, ` +
      `${a.count} alertas nuevas (de ${alertas.length}), ${b.count} entradas de bitácora nuevas.`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
