# API — Alerta Temprana de Deserción Escolar (Caso C)

NestJS 12 · TypeScript · Prisma 7 · PostgreSQL 17 (Docker)

## Levantar en desarrollo

Necesitas Docker Desktop encendido.

```powershell
cd backend
copy .env.example .env
npm install            # también genera el cliente de Prisma
npm run db:levantar    # PostgreSQL en Docker
npm run db:migrar      # crea las tablas
npm run db:semilla     # usuarios, estudiantes y semanas de prueba
npm run start:dev
```

- API: http://localhost:3000/api
- Salud: http://localhost:3000/api/salud (debe decir `"baseDatos": "ok"`)
- Reglas compartidas: http://localhost:3000/api/reglas
- Documentación Swagger: http://localhost:3000/api/docs

### Cuentas de la semilla

Las mismas de la demo del frontend; la contraseña es `SEMILLA_PASSWORD` de `.env` (solo desarrollo).

| Correo | Rol |
| --- | --- |
| `laura.ramirez@utng.edu.mx` | Tutor A — 6 estudiantes del frontend + 9 casos límite (grupo `QA1`) |
| `carlos.mendoza@utng.edu.mx` | Tutor B — 6 estudiantes (para probar el aislamiento) |
| `coordinacion@utng.edu.mx` | Coordinador |

## Scripts

| Script                 | Qué hace                                           |
| ---------------------- | -------------------------------------------------- |
| `npm run start:dev`    | Levanta la API y se recarga al guardar             |
| `npm run build`        | Compila a `dist/`                                  |
| `npm run start:prod`   | Ejecuta lo compilado                               |
| `npm run db:levantar`  | Arranca PostgreSQL con `docker compose up -d`      |
| `npm run db:migrar`    | Aplica/crea migraciones (`prisma migrate dev`)     |
| `npm run db:desplegar` | Aplica migraciones en producción (`migrate deploy`) |
| `npm run db:semilla`   | Carga los datos de prueba (se puede repetir)       |
| `npm run db:estudio`   | Abre Prisma Studio para ver las tablas             |

## Documentación

- Plan y decisiones: [`docs/plan-orquestador-backend.md`](../docs/plan-orquestador-backend.md)
- Contratos (puertos, errores, endpoints): [`docs/contratos-backend.md`](../docs/contratos-backend.md)
- Agentes: [`.agents/backend/`](../.agents/backend/)
