# API — Alerta Temprana de Deserción Escolar (Caso C)

NestJS 12 · TypeScript · (Prisma + PostgreSQL en camino, agente 03a)

## Levantar en desarrollo

```powershell
cd backend
npm install
copy .env.example .env
npm run start:dev
```

- API: http://localhost:3000/api
- Salud: http://localhost:3000/api/salud
- Reglas compartidas: http://localhost:3000/api/reglas
- Documentación Swagger: http://localhost:3000/api/docs

## Scripts

| Script               | Qué hace                               |
| -------------------- | -------------------------------------- |
| `npm run start:dev`  | Levanta la API y se recarga al guardar |
| `npm run build`      | Compila a `dist/`                      |
| `npm run start:prod` | Ejecuta lo compilado                   |

## Documentación

- Plan y decisiones: [`docs/plan-orquestador-backend.md`](../docs/plan-orquestador-backend.md)
- Contratos (puertos, errores, endpoints): [`docs/contratos-backend.md`](../docs/contratos-backend.md)
- Agentes: [`.agents/backend/`](../.agents/backend/)
