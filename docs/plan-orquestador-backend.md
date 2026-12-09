# Plan del Orquestador — Backend (Caso C)

> Documento del orquestador del backend. Define fases, territorios, contratos y las decisiones
> que los demás agentes deben respetar. No contiene código.

## 1. Estado de las fases

| Fase | Agente                        | Estado                                                               |
| ---- | ----------------------------- | -------------------------------------------------------------------- |
| 1    | `02-arquitecto-back`          | Entregado — `backend/src/compartido/**`                              |
| 2    | `05-integracion-modulos-back` | Entregado — ensamble, `/api/salud`, `/api/reglas`, Swagger, Motor IA |
| 2    | `03a-base-datos-back`         | Pendiente — puede empezar (puertos publicados)                       |
| 3    | `03b-authenticacion-back`     | Bloqueada hasta 03a                                                  |
| 3    | `04-crud-back`                | Bloqueada hasta 03a y 03b                                            |
| 4    | `06-qa-back`                  | Al final                                                             |
| 5    | `07-despliegue-back`          | Al final                                                             |

## 2. Cómo se conecta un módulo nuevo

1. El agente crea `backend/src/modulos/<nombre>/` con sus capas (`aplicacion/`, `infraestructura/`, `presentacion/`).
2. Implementa los puertos de `compartido/dominio/puertos.ts` y los registra con su token de `tokens.ts`.
3. Avisa al agente 05, que añade una línea en `app.module.ts`.

## 3. Decisiones tomadas (obligatorias)

| #   | Tema                   | Decisión                                                                                                                        |
| --- | ---------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| D1  | Formato de error       | `{ estado, codigo, mensaje, errores?, ruta, fecha }`; `errores` por campo en 400/409                                            |
| D2  | Validación             | En el dominio (`validarFormulario`), no con class-validator                                                                     |
| D3  | Motor IA del servidor  | Lo integra 05 en `modulos/motor` con la misma fórmula del frontend (40/30/30). 04 lo usa con `@Inject(MOTOR_RIESGO)`            |
| D4  | Variables P y T        | `RegistroSemanal` añade `parcialesReprobados Int?` y `semanasSinEntregar Int?` (opcionales). Sin dato → la proposición es falsa |
| D5  | Alerta                 | Guarda también `porcentajeGlobal`, `logica` (A, P, T, G) y `versionModelo` para la trazabilidad (RF4)                           |
| D6  | Límite general         | 120 peticiones/min por IP. El bloqueo de login (429) es de 03b con `LIMITE_LOGIN_POR_MINUTO`                                    |
| D7  | Dependencias de Prisma | Van en `backend/package.json`, no en el `package.json` del frontend                                                             |

## 4. Diferencias detectadas con el frontend

El integrador API del frontend (`08-integrador-api`) las resuelve en su mapeador; el dominio del frontend no cambia.

| #   | Frontend hoy                                         | Backend (agentes 03b/04)                        | Quién ajusta                                                                |
| --- | ---------------------------------------------------- | ----------------------------------------------- | --------------------------------------------------------------------------- |
| F1  | Lee errores de `cuerpo.campos`                       | Responde `cuerpo.errores`                       | Integrador frontend                                                         |
| F2  | Login envía `{ correo, contrasena }`                 | Espera `{ correo, password }`                   | Integrador frontend                                                         |
| F3  | Contraseña mínima de 8                               | Mínima de 6 (03b)                               | Decidir equipo — se dejó 6 como dice 03b                                    |
| F4  | Rutas `/estudiantes/:id/registros`                   | `/estudiantes/:id/semanas/:semana` y `/simular` | Integrador frontend                                                         |
| F5  | Estado de alerta `nueva / en_seguimiento / atendida` | `NUEVA / ATENDIDA` (03a)                        | 03a: agregar `EN_SEGUIMIENTO` o el frontend lo deriva de las intervenciones |
| F6  | Factor `promedioParcial`                             | Factor `promedio`                               | Integrador frontend                                                         |

## 5. Para el agente 03a (pendientes del esquema)
- Agregar `parcialesReprobados Int?` y `semanasSinEntregar Int?` a `RegistroSemanal` (D4).
- Agregar `porcentajeGlobal Float`, `logicaJson Json` y `versionModelo String` a `Alerta` (D5).
- Registrar `SONDA_BASE_DATOS` (un `SELECT 1`) para que `/api/salud` informe la base.
- Mover `@prisma/client` y `prisma` del `package.json` raíz a `backend/package.json` (D7).
