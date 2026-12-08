# Reporte de entrega — Agente 02 Arquitecto

## Árbol de carpetas por capa

```
src/
├── dominio/                  ← no depende de nada
│   ├── reglas.ts             reglas porcentuales (80/60/85 %, G ≡ (A ∧ P) ∨ T)
│   ├── errores.ts            ErrorNegocio, ErrorValidacion, ErrorNoEncontrado, ErrorAcceso, ErrorCredenciales
│   ├── reglas-campos.ts      reglas de campos de cada formulario + validación
│   ├── entidades.ts          entidades + normalizar*
│   ├── repositorios.ts       contratos de repositorio
│   └── motor-riesgo.ts       contrato del Motor IA (lo implementa 08)
├── aplicacion/
│   └── casos-uso.ts          una función por acción del usuario
├── infraestructura/
│   ├── local/                localStorage + semilla (modo actual)
│   ├── api/                  cliente HTTP con los mismos contratos (VITE_API_URL)
│   ├── motor-ia/             ← territorio del agente 08
│   └── contenedor.ts         arma todo; exporta `casosUso`
└── presentacion/             ← territorio de 03, 04, 05, 06
```

**Cómo se usa desde una pantalla:**

```ts
import { casosUso } from '../infraestructura/contenedor'
const sesion = await casosUso.iniciarSesion({ correo, contrasena })
const filas = await casosUso.listarMisEstudiantes(sesion)
```

## Reglas porcentuales (`src/dominio/reglas.ts`)

| Constante / función | Valor | Uso |
|---|---|---|
| `LIMITE_FUERA_DE_RIESGO` | 80 | 80–100 % → Fuera de riesgo |
| `LIMITE_RIESGO_MEDIO` | 60 | 60–79 % → Riesgo medio |
| — | — | 0–59 % → Riesgo alto |
| `UMBRAL_DERECHO_EVALUACION` | 85 | < 85 % de asistencia → sin derecho a evaluación |
| `UMBRAL_ASISTENCIA_A` | 70 | A: asistencia < 70 % |
| `MINIMO_PARCIALES_REPROBADOS_P` | 2 | P: ≥ 2 parciales reprobados |
| `SEMANAS_SIN_ENTREGAR_T` | 3 | T: 3 semanas seguidas sin entregar |
| `clasificarRiesgo(%)` | — | devuelve `NivelRiesgo` |
| `tieneDerechoEvaluacion(%)` | — | boolean |
| `formatearPorcentaje(%)` | — | `"72,5 %"` — usar SIEMPRE para mostrar |
| `ETIQUETA_NIVEL` | — | textos neutros para los badges |

## Contratos publicados

| Contrato | Operaciones | Errores |
|---|---|---|
| `RepositorioTutores` | `listar`, `obtener(id)`, `verificarCredenciales(correo, contrasena)` | NoEncontrado, Credenciales |
| `RepositorioEstudiantes` | `listar({tutorId?, cuatrimestre?})`, `obtener(id)` | NoEncontrado |
| `RepositorioRegistros` | `listarPorEstudiante(id)`, `guardar(registro)` (reemplaza la semana) | Negocio |
| `RepositorioAlertas` | `listar({tutorId?, estudianteId?, semana?})`, `obtener`, `guardar`, `cambiarEstado` | NoEncontrado |
| `RepositorioBitacora` | `listar({tutorId?, estudianteId?})`, `registrar(entrada)` | Negocio |
| `RepositorioIntervenciones` | `listarPorAlerta`, `listarPorEstudiante`, `guardar` | Negocio |
| `RepositorioSesion` | `obtener`, `guardar`, `cerrar` | — |
| `MotorRiesgo` (08) | `evaluar(registro) → ResultadoRiesgo` | — |

### `ResultadoRiesgo` (lo que debe devolver el Motor IA)

| Campo | Tipo | Significado |
|---|---|---|
| `porcentaje` | 0–100 | Cumplimiento académico compuesto |
| `nivel` | `NivelRiesgo` | Usar `clasificarRiesgo` |
| `derechoEvaluacion` | boolean | Asistencia ≥ 85 % |
| `logica` | `{A, P, T, G}` | Evaluación de G ≡ (A ∧ P) ∨ T |
| `generaAlerta` | boolean | Nivel medio/alto **o** G verdadera |
| `factores` | `Factor[]` | Ordenados por influencia, en lenguaje claro |
| `versionModelo` | string | Para la bitácora (RF4) |

Para conectarlo: `registrarMotor(miMotor)` desde `src/infraestructura/contenedor.ts`.
Mientras no exista, los casos de uso que evalúan lanzan `ErrorNegocio` con código `MOTOR_PENDIENTE`.

## Casos de uso (`casosUso.*`)

| Caso de uso | Requisito | Quién |
|---|---|---|
| `iniciarSesion`, `obtenerSesion`, `cerrarSesion` | RNF1 | 04 |
| `listarMisEstudiantes(sesion, {cuatrimestre?})` | RNF1 | 05/06 |
| `consultarHistorial(sesion, estudianteId)` | RF3 | 05 |
| `registrarSemana(sesion, estudianteId, datos)` | RF1, RF2, RF4 | 05 (simulador) |
| `listarAlertas`, `consultarAlerta` | RF2, RF4 | 05 |
| `registrarIntervencion`, `marcarAlertaAtendida` | Decisión humana | 05 |
| `consultarBitacora` | RF4 | 05 |
| `listarTutores` (solo coordinador) | RNF1 | 05 |

Todos aplican el aislamiento por tutor: un tutor que pide un estudiante ajeno recibe `ErrorAcceso`.

## Reglas de campos implementadas (`src/dominio/reglas-campos.ts`)

| Formulario | Campo | Tipo | Reglas |
|---|---|---|---|
| Inicio de sesión | `correo` | correo | obligatorio, ≤ 120 |
| | `contrasena` | contraseña | obligatorio, 8–64 |
| Registro semanal | `semana` | entero | 1–6 |
| | `asistencia`, `entregas`, `promedioParcial` | porcentaje | 0–100 % |
| | `parcialesReprobados`, `semanasSinEntregar` | entero | 0–6 |
| Intervención | `tipo` | selección | Entrevista, Canalización, Asesoría académica, Seguimiento, Otro |
| | `nota` | área de texto | 10–1000 |

Orden de validación: vacío → formato → longitud → rango → opción. Un campo vacío no es un cero.
`ErrorValidacion.campos` trae un mensaje por campo para pintarlo bajo cada control.

## Semilla disponible

- 3 cuentas: `laura.ramirez@utng.edu.mx` (tutora), `carlos.mendoza@utng.edu.mx` (tutor),
  `coordinacion@utng.edu.mx` (coordinadora). Contraseña de prueba: `Tutor2026!`.
- 12 estudiantes de 1.º a 3.º cuatrimestre, 6 por tutor.
- Registros de las semanas 1–3 con 6 perfiles (estable, en descenso, mejora, riesgo alto,
  riesgo medio por entregas, en el límite del 85 %).
- Sin datos de bachillerato ni distancia al campus (mitigación del Riesgo 2 del informe).
- `reiniciarDatos()` en `src/infraestructura/local/semilla.ts` borra todo y vuelve a sembrar.

---

# Ampliación de contratos — Fases 2 y 3 (Orquestador)

## Motor IA (`08-motor-ia`, `src/infraestructura/motor-ia/motor-riesgo.ts`)

| Aspecto | Definición |
|---|---|
| Porcentaje global | `asistencia*0.40 + entregas*0.30 + promedioParcial*0.30`, recortado a 0–100 % (1 decimal) |
| Nivel | `clasificarRiesgo(porcentaje)` de `dominio/reglas.ts` (80/60) |
| Derecho a evaluación | `tieneDerechoEvaluacion(asistencia)` ≥ 85 %, independiente de la banda |
| Lógica | `A: asistencia < 70 %`, `P: parcialesReprobados >= 2`, `T: semanasSinEntregar >= 3`, `G = (A && P) \|\| T` |
| Alerta | `generaAlerta = nivel !== fuera_de_riesgo \|\| G` |
| Factores | 3 variables; `peso` = proporción del déficit ponderado total que aporta cada una, ordenados de mayor a menor, con descripción en lenguaje claro y `%` |
| Conexión | `contenedor.ts` registra `motorRiesgo` por defecto (sustituye al marcador `MOTOR_PENDIENTE`) |

## Ajustes del Arquitecto requeridos por la Fase 3 (05/04)

- `Estudiante`: nuevos campos `apellidos`, `correo`, `activo` (desactivar ≠ borrar).
- `Tutor`: campo `activo` (desactivado no inicia sesión).
- `Intervencion`: campo `estado` (`pendiente | en_seguimiento | cerrada`) y `fecha` respetada al guardar.
- `Sesion`: campo `expira` (caducidad 8 h; al vencer se limpia y el login avisa).
- `AccionBitacora`: + `cierre_sesion`, `estudiante_registrado`, `estudiante_actualizado`, `estudiante_desactivado`.
- Repositorios: `guardar`/`actualizar` en tutores, estudiantes e intervenciones; `listar` con filtro e `incluirInactivos` en estudiantes; `listar`/`obtener` en intervenciones.
- Casos de uso nuevos: `crearEstudiante`, `actualizarEstudiante`, `desactivarEstudiante`, `evaluarSemana` (vista previa sin persistir), `registrarIntervencionEstudiante`, `listarIntervenciones`, `obtenerIntervencion`, `actualizarIntervencion`, `crearTutor`, `desactivarTutor`, `reactivarTutor`; `cerrarSesion` asíncrono con registro en bitácora; `sesionCaducada()`/`limpiarAvisoCaducada()`.
- Coordinación en `listarMisEstudiantes`: `resultado` y `ultimoRegistro` en `null` (sin porcentaje ni banda).
- Semilla v2: estudiantes con apellidos/correo/activo; 14 alertas y su bitácora generadas por el Motor IA sobre los registros semilla.
- Reglas de campo nuevas: `REGLAS_ESTUDIANTE` (sin números en nombres, solo dígitos en matrícula, cuatrimestre 1–3), `REGLAS_TUTOR`, e `Intervencion.fecha` (no futura) + `estado` en `REGLAS_INTERVENCION`.
