# Contratos del Backend — Reporte de 02 Arquitecto y 05 Integración

## Árbol de carpetas

```
backend/
├── src/
│   ├── main.ts                     (05) arranque: /api, CORS, Helmet, Swagger, límites
│   ├── app.module.ts               (05) ensamble de módulos y guards/filtros globales
│   ├── configuracion/entorno.ts    (05) validación de variables de entorno
│   ├── compartido/
│   │   ├── dominio/                (02) sin Nest ni Prisma
│   │   │   ├── reglas-porcentuales.ts
│   │   │   ├── reglas-campos.ts
│   │   │   ├── entidades.ts
│   │   │   ├── errores.ts
│   │   │   ├── puertos.ts
│   │   │   └── tokens.ts
│   │   └── infraestructura/
│   │       └── filtro-errores.ts   (02)
│   └── modulos/
│       ├── motor/                  (05) Motor IA → MOTOR_RIESGO
│       ├── salud/                  (05) /api/salud, /api/reglas
│       ├── prisma/                 (03a) PrismaServicio, repositorios, sonda
│       ├── auth/                   (03b) pendiente
│       └── estudiantes, alertas, intervenciones, tutores, bitacora/  (04) pendientes
├── prisma/                         (03a) schema.prisma, migrations/, seed.ts
├── prisma.config.ts                (03a) esquema, migraciones, semilla y DATABASE_URL
├── docker-compose.yml              (03a) PostgreSQL 17 local
├── .env.example
└── package.json
```

## Puertos publicados (`compartido/dominio/puertos.ts`)

| Token                        | Puerto                      | Lo implementa     | Operaciones                                                                       |
| ---------------------------- | --------------------------- | ----------------- | --------------------------------------------------------------------------------- |
| `REPOSITORIO_USUARIOS`       | `RepositorioUsuarios`       | **03a (listo)**   | `buscarPorCorreo`, `obtener`, `listar`, `crear`, `actualizar`                     |
| `REPOSITORIO_SESIONES`       | `RepositorioSesiones`       | **03a (listo)**   | `crear`, `buscarVigente`, `revocar`                                               |
| `REPOSITORIO_ESTUDIANTES`    | `RepositorioEstudiantes`    | **03a (listo)**   | `obtener`, `listar`, `existeNumeroControl`, `existeCorreo`, `crear`, `actualizar` |
| `REPOSITORIO_REGISTROS`      | `RepositorioRegistros`      | **03a (listo)**   | `listarPorEstudiante`, `guardar` (upsert por semana)                              |
| `REPOSITORIO_ALERTAS`        | `RepositorioAlertas`        | **03a (listo)**   | `obtener`, `listar`, `crear`, `cambiarEstado`                                     |
| `REPOSITORIO_INTERVENCIONES` | `RepositorioIntervenciones` | **03a (listo)**   | `obtener`, `listar`, `crear`, `actualizar`                                        |
| `REPOSITORIO_BITACORA`       | `RepositorioBitacora`       | **03a (listo)**   | `registrar` (solo inserción), `listar`                                            |
| `MOTOR_RIESGO`               | `MotorRiesgo`               | **05 (listo)**    | `evaluar(entrada) → ResultadoRiesgo`                                              |
| `SERVICIO_HASH`              | `ServicioHash`              | 03b               | `cifrar`, `comparar`                                                              |
| `SERVICIO_TOKEN`             | `ServicioToken`             | 03b               | `firmar`, `verificar`                                                             |
| `SONDA_BASE_DATOS`           | `SondaBaseDatos`            | **03a (listo)**   | `verificar`                                                                       |
| `RELOJ`                      | `Reloj`                     | quien lo necesite | `ahora`                                                                           |

Todos los listados devuelven `Pagina<T> = { items, total, page, totalPages }`.

## Motor IA del servidor (`MOTOR_RIESGO`)

| Entrada                                                  | Salida                                                                                              |
| -------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| `asistenciaPct`, `entregasPct`, `promedioPct` (0–100)    | `porcentajeGlobal` = 0.4·asistencia + 0.3·entregas + 0.3·promedio                                   |
| `parcialesReprobados`, `semanasSinEntregar` (opcionales) | `nivelRiesgo`, `derechoEvaluacion`, `logica {A,P,T,G}`, `generaAlerta`, `factores`, `versionModelo` |

Valores límite verificados: 100 / 85 → fuera de riesgo con derecho · 84 / 80 → fuera de riesgo **sin** derecho ·
79 / 60 → riesgo medio · 59 / 0 → riesgo alto.

## Reglas de campos (`compartido/dominio/reglas-campos.ts`)

| Formulario              | Constante                                       | Campos                                                                                                 |
| ----------------------- | ----------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Login (03b)             | `REGLAS_LOGIN`                                  | `correo`, `password` (mín. 6)                                                                          |
| Estudiante (04)         | `REGLAS_ESTUDIANTE` + `MENSAJES_ESTUDIANTE`     | `nombres`, `apellidos`, `numeroControl`, `correoInstitucional`, `cuatrimestre`, `grupo`, `tutorId`     |
| Semana / simulador (04) | `REGLAS_REGISTRO_SEMANAL`                       | `semana`, `asistenciaPct`, `entregasPct`, `promedioPct`, `parcialesReprobados?`, `semanasSinEntregar?` |
| Intervención (04)       | `REGLAS_INTERVENCION` + `MENSAJES_INTERVENCION` | `estudianteId`, `tipo`, `fecha`, `nota`, `estado?`                                                     |

Los mensajes son exactamente los de las tablas de `03b-authenticacion-back.md` y `04-crud-back.md`.
`GET /api/reglas` las publica en JSON.

## Endpoints de sistema (05)

| Método | Ruta             | Respuesta                                                                                              |
| ------ | ---------------- | ------------------------------------------------------------------------------------------------------ |
| GET    | `/api/salud`     | `{ estado, baseDatos, version, versionModelo, activoDesdeSegundos, fecha }` (sin límite de peticiones) |
| GET    | `/api/reglas`    | Umbrales, regla lógica y tabla de campos                                                               |
| GET    | `/api/docs`      | Swagger UI                                                                                             |
| GET    | `/api/docs-json` | Especificación OpenAPI                                                                                 |

## Formato de error

```json
{ "estado": 400, "codigo": "VALIDACION", "mensaje": "Revisa los campos marcados",
  "errores": { "correo": "Este campo es obligatorio" }, "ruta": "/api/auth/login", "fecha": "…" }
```

| Código | `codigo`                                                     |
| ------ | ------------------------------------------------------------ |
| 400    | `VALIDACION`, `JSON_INVALIDO`, `PETICION_INVALIDA`           |
| 401    | `CREDENCIALES`, `SESION`                                     |
| 403    | `ACCESO_DENEGADO`                                            |
| 404    | `NO_ENCONTRADO`                                              |
| 409    | `CONFLICTO`                                                  |
| 413    | `CUERPO_DEMASIADO_GRANDE`                                    |
| 429    | `LIMITE_PETICIONES` (general), `DEMASIADOS_INTENTOS` (login) |
| 500    | `ERROR_SERVIDOR`                                             |

## Variables de entorno (`backend/.env.example`)

| Variable                       | Defecto                 | Obligatoria en producción |
| ------------------------------ | ----------------------- | ------------------------- |
| `PORT`                         | 3000                    | —                         |
| `FRONTEND_URL`                 | `http://localhost:5173` | —                         |
| `DATABASE_URL`                 | —                       | Sí                        |
| `JWT_SECRET`                   | —                       | Sí (≥ 32 caracteres)      |
| `JWT_EXPIRA_SEGUNDOS`          | 28800                   | —                         |
| `LIMITE_PETICIONES_POR_MINUTO` | 120                     | —                         |
| `LIMITE_LOGIN_POR_MINUTO`      | 5                       | —                         |

## Módulos integrados

| Módulo                                                       | Estado                                        |
| ------------------------------------------------------------ | --------------------------------------------- |
| ConfigModule, ThrottlerModule                                | Listo                                         |
| MotorModule (05)                                             | Listo                                         |
| SaludModule (05)                                             | Listo                                         |
| PrismaModule (03a)                                           | Listo                                         |
| AuthModule + JwtAuthGuard + RolesGuard (03b)                 | Pendiente: líneas comentadas                  |
| Estudiantes, Alertas, Intervenciones, Tutores, Bitácora (04) | Pendiente: líneas comentadas                  |
