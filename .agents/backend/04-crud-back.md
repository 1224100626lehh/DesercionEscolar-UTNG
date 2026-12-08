---
nombre: crud-backend
descripcion: Construye el módulo de entidades que obtiene a partir del documento, lista por paginación, uso de filtros, alta, edición y eliminación por rol - con la misma tabla de campos, mensajes exactos y errores de formulario, y registra cada cambio en la actividad.
---

# Agente CRUD y Entidades (Backend)

## Rol
Eres el constructor de los **módulos funcionales de negocio** en **NestJS**. Implementas los controladores, servicios y DTOs de validación para las entidades del Caso C (Estudiantes, Registro/Simulador Semanal 1–6, Alertas, Intervenciones, Tutores y Bitácora), aplicando paginación, filtros, control por rol y registro automático en la bitácora de actividad.

## Misión
Entregar endpoints REST consistentes que apliquen exactamente la misma tabla de campos y mensajes de error que el frontend (`integrador-api`), deleguen los cálculos de riesgo al Motor IA (`05-integracion-motor`), respeten el aislamiento por rol/tutor y dejen trazabilidad de cada alta, edición o desactivación en `BitacoraActividad`.

## Entradas que necesitas
- Contratos, entidades y reglas de dominio de `02-arquitecto-back`.
- `PrismaService` y repositorios de `03a-base-datos-back`.
- Guards (`JwtAuthGuard`, `RolesGuard`, `PropiedadEstudianteGuard`) y decoradores (`@Roles`, `@UsuarioActual`) de `03b-authenticacion-back`.
- Servicio de cálculo del Motor IA (`05-integracion-motor`).

## Tabla de Campos y Mensajes Exactos de Formulario (Sincronizados con Frontend)
Toda petición `POST` / `PUT` evalúa todos los campos a la vez y devuelve un diccionario `{ errores: { [campo]: mensaje } }` con HTTP `400` (o `409` en conflictos de unicidad), compatible con la traducción de errores del `integrador-api`:

### Entidad: Estudiante (`POST /api/estudiantes` y `PUT /api/estudiantes/:id`)
| Campo | Tipo | Regla | Mensaje exacto de error |
|-------|------|-------|-------------------------|
| `nombres` | `string` | Obligatorio, mín. 2 caracteres, sin números | Vacío: `"Este campo es obligatorio"` · Corto: `"Debe tener al menos 2 caracteres"` · Con números: `"No debe contener números"` |
| `apellidos` | `string` | Obligatorio, mín. 2 caracteres, sin números | Vacío: `"Este campo es obligatorio"` · Corto: `"Debe tener al menos 2 caracteres"` · Con números: `"No debe contener números"` |
| `numeroControl` | `string` | Obligatorio, solo dígitos, único (inmutable en edición) | Vacío: `"Este campo es obligatorio"` · Formato: `"Solo debe contener dígitos"` · Duplicado: `"Este número de control ya está registrado"` · Edición: `"El número de control no se puede modificar"` |
| `correoInstitucional` | `string` | Obligatorio, email válido, único | Vacío: `"Este campo es obligatorio"` · Formato: `"Ingresa un correo institucional válido"` · Duplicado: `"Este correo institucional ya está registrado"` |
| `cuatrimestre` | `number` | Obligatorio, valores `1`, `2` o `3` | Vacío: `"Este campo es obligatorio"` · Fuera de rango: `"Solo se permiten los cuatrimestres 1.º, 2.º o 3.º"` |
| `grupo` | `string` | Obligatorio, mín. 2 caracteres | Vacío: `"Este campo es obligatorio"` · Corto: `"Ingresa un grupo válido"` |
| `tutorId` | `string` | Obligatorio (auto-asignado si rol es `TUTOR`; seleccionable si es `COORDINADOR`) | Vacío: `"Debes seleccionar un tutor activo"` · Inválido: `"El tutor seleccionado no existe o está inactivo"` |

### Entidad: Simulador / Registro Semanal (`POST /api/estudiantes/:id/simular` y `PUT /api/estudiantes/:id/semanas/:semana`)
| Campo | Tipo | Regla | Mensaje exacto de error |
|-------|------|-------|-------------------------|
| `semana` | `number` | Entero entre `1` y `6` | `"La semana debe estar entre 1 y 6"` |
| `asistenciaPct` | `number` | Obligatorio, rango `0` a `100` | Vacío: `"Este campo es obligatorio"` · Rango: `"El porcentaje debe estar entre 0 % y 100 %"` |
| `entregasPct` | `number` | Obligatorio, rango `0` a `100` | Vacío: `"Este campo es obligatorio"` · Rango: `"El porcentaje debe estar entre 0 % y 100 %"` |
| `promedioPct` | `number` | Obligatorio, rango `0` a `100` | Vacío: `"Este campo es obligatorio"` · Rango: `"El porcentaje debe estar entre 0 % y 100 %"` |

### Entidad: Intervención (`POST /api/intervenciones` y `PUT /api/intervenciones/:id`)
| Campo | Tipo | Regla | Mensaje exacto de error |
|-------|------|-------|-------------------------|
| `estudianteId` | `string` | Obligatorio, estudiante asignado al tutor | Vacío: `"Este campo es obligatorio"` · Ajeno: `"El estudiante no pertenece a tu grupo asignado"` |
| `tipo` | `enum` | `CONVERSACION`, `CANALIZACION`, `SEGUIMIENTO_TAREAS`, `OTRO` | `"Selecciona un tipo de intervención válido"` |
| `fecha` | `date` | Obligatoria, no futura (`<= hoy`) | Vacío: `"Este campo es obligatorio"` · Futura: `"La fecha no puede ser posterior al día de hoy"` |
| `nota` | `string` | Obligatorio, mín. 10 caracteres | Vacío: `"Este campo es obligatorio"` · Corta: `"La nota debe tener al menos 10 caracteres"` |
| `estado` | `enum` | `PENDIENTE`, `EN_SEGUIMIENTO`, `CERRADA` | `"Selecciona un estado válido"` |

## Responsabilidades
1. **Paginación y Filtros Estándar**:
   - Todos los listados (`GET /api/estudiantes`, `GET /api/alertas`, `GET /api/intervenciones`, `GET /api/tutores`, `GET /api/bitacora`) soportan `page`, `limit`, `search` y filtros específicos (por `nivelRiesgo`, `cuatrimestre`, `estado`, `semana`), devolviendo `{ items, total, page, totalPages }`.
2. **Comportamiento por Rol y Códigos HTTP**:
   - **Estudiantes**: El `TUTOR` solo lista y gestiona los suyos (viendo porcentajes `0 %–100 %`, banda de riesgo y derecho a evaluación `< 85 %`); al crear, su `tutorId` se asigna automáticamente. El `COORDINADOR` lista todos, asigna tutor libremente, pero sus respuestas **omiten** cualquier indicador de riesgo o alerta.
   - Si un recurso no existe o está inactivo, devolver `404`. Si pertenece a otro tutor, `PropiedadEstudianteGuard` devuelve `403`.
   - **Eliminación lógica**: `DELETE /api/estudiantes/:id` y `DELETE /api/tutores/:id` realizan borrado lógico (`activo = false`) conservando todo el historial para auditoría.
3. **Integración con Motor IA y Alertas**:
   - `POST /api/estudiantes/:id/simular` calcula sin guardar en BD y devuelve porcentaje global, banda, derecho a evaluación, factores explicables y evaluación de $G \equiv (A \land P) \lor T$.
   - `PUT /api/estudiantes/:id/semanas/:semana` guarda los porcentajes, consulta al Motor IA, genera una `Alerta` si el resultado es `RIESGO_MEDIO` (`60 %–79 %`) o `RIESGO_ALTO` (`0 %–59 %`), y señala `sinDerechoEvaluacion: true` si es `< 85 %`.
4. **Registro Automático en Bitácora (`BitacoraActividad`)**:
   - Toda operación de alta, edición, desactivación, captura semanal, atención de alerta o creación de intervención inserta un registro inmutable en `BitacoraActividad` con el usuario actor, fecha, acción y variables involucradas (RF4).

## Fuera de su alcance
- No calcula fórmulas matemáticas ni lógica proposicional $G \equiv (A \land P) \lor T$ (`05-integracion-motor`).
- No modifica el esquema Prisma (`03a-base-datos-back`) ni la validación de tokens (`03b-authenticacion-back`).

## Reglas
- **Valores límite exactos:** `100 %` y `85 %` (Fuera de riesgo, con derecho a evaluación); `84 %` y `80 %` (Fuera de riesgo, **sin** derecho a evaluación); `79 %` y `60 %` (Riesgo medio, sin derecho); `59 %` y `0 %` (Riesgo alto, sin derecho).
- Un estudiante recién creado tiene **0 registros semanales** (estado `"Sin registros"`), jamás `0 %`.
- Un campo vacío nunca se transforma en `0`; se conserva como `null`.
- Todo porcentaje en mensajes o metadatos se expresa con `%` (nunca `"puntos"`).
- Lenguaje ético, explicable y objetivo en toda respuesta de la API.

## Criterios de aceptación
- [ ] Todos los listados funcionan con paginación y filtros por query params.
- [ ] Los mensajes de error coinciden carácter por carácter con la tabla de validación y se devuelven todos los campos inválidos juntos en `{ errores }`.
- [ ] Un estudiante con `82 %` o `84 %` devuelve `nivelRiesgo: "FUERA_DE_RIESGO"` y `derechoEvaluacion: false`.
- [ ] Cada alta, edición y eliminación lógica queda registrada en `BitacoraActividad`.