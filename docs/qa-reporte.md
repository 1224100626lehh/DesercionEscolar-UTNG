# Reporte QA — Sistema de Alerta Temprana de Deserción Escolar (Caso C)

**Veredicto: APROBADO CON OBSERVACIONES** (sin hallazgos críticos ni altos abiertos)

Fecha: 2026-12-08 · Agente: `07-qa` (ejecutado por el Orquestador tras las Fases 1–3)

## Resumen de compilación

| Prueba | Resultado |
|---|---|
| `npm install` | ✅ 496 paquetes, sin errores (1 vulnerabilidad alta preexistente en dev; ver #5) |
| `npm run build` (`tsc -b && vite build`) | ✅ Sin errores; chunks lazy por módulo de seguimiento |
| `npm run lint` | ✅ 0 errores, 0 warnings |
| `npm run preview` + `GET /estudiantes` | ✅ HTTP 200, SPA servida con respaldo de ruta profunda |

## Pruebas porcentuales y de lógica (ejecutadas, 63/63 ✅)

Script temporal de QA contra el Motor IA real y los casos de uso con repositorios en
memoria (compilado a CommonJS en `%TEMP%` y eliminado tras la corrida; los valores de
abajo son la salida obtenida):

| Entrada | Esperado | Obtenido |
|---|---|---|
| 100 % | Fuera de riesgo, con derecho | ✅ `fuera_de_riesgo`, derecho = sí |
| 85 % | Fuera de riesgo, con derecho | ✅ idem |
| 84 % | Fuera de riesgo, sin derecho | ✅ idem |
| 82 % | Fuera de riesgo, sin derecho (indicador independiente) | ✅ idem |
| 80 % | Fuera de riesgo, sin derecho | ✅ idem |
| 79 % | Riesgo medio, alerta, sin derecho | ✅ idem |
| 60 % | Riesgo medio, alerta, sin derecho | ✅ idem |
| 59 % | Riesgo alto, alerta prioritaria, sin derecho | ✅ idem |
| 0 % | Riesgo alto, sin derecho | ✅ idem |
| G ≡ (A∧P)∨T (8 combinaciones) | Resultado de la tabla de verdad | ✅ 8/8 |
| G verdadera con 86 % (fuera de riesgo) | Genera alerta por la regla de respaldo | ✅ |
| Fuera de riesgo, G falsa | Sin alerta | ✅ |
| Entradas 120 % | Porcentaje recortado a 100 % | ✅ |
| Factores | Ordenados por influencia, pesos suman ≈ 1, descripciones con `%` | ✅ |

Además: `formatearPorcentaje` siempre termina en ` %`; grep de `puntos` en `src/` = 0 coincidencias.

## Aislamiento y permisos (ejecutados con 2 tutores + coordinación)

| Prueba | Resultado |
|---|---|
| Tutor 1 lista solo a sus estudiantes | ✅ |
| Tutor 1 abre historial de estudiante del tutor 2 | ✅ `ACCESO_DENEGADO`, y por ruta (`RutaPropia` → `/no-autorizado`) |
| Tutor asigna estudiante a otro tutor | ✅ Rechazado (`tutorId`), también forzando en el caso de uso |
| Duplicados (matrícula/correo) y nombre con dígitos | ✅ Todos los errores a la vez (tras la corrección #1) |
| Matrícula editable | ✅ Rechazada: inmutable |
| Coordinación: lista sin porcentaje ni banda | ✅ `resultado`/`ultimoRegistro` en `null` |
| Coordinación usa el simulador | ✅ Rechazado |
| Vista previa del simulador | ✅ Evalúa sin persistir (`evaluarSemana`) |
| Semana 4 en riesgo alto | ✅ Genera alerta; no visible para el tutor 2 |
| Intervención con fecha futura | ✅ Rechazada por campo |
| Intervención ligada a alerta | ✅ Alerta pasa a `en_seguimiento` |
| Sesión caducada (fecha pasada) | ✅ Se limpia y devuelve `null`; el login avisa |
| Cerrar sesión | ✅ Limpia la sesión persistida |

## Hallazgos

| # | Severidad | Pantalla/módulo | Esperado | Obtenido | Agente | Estado |
|---|---|---|---|---|---|---|
| 1 | Alto | Agregar estudiante (`casos-uso.crearEstudiante`) | Todos los errores a la vez, incluidos duplicados (05) | La validación de campos lanzaba antes que la unicidad: solo llegaba el primer grupo | 02/05 | ✅ Corregido y reprobado (63/63) |
| 2 | Bajo | Presentación importa `casosUso` desde `infraestructura/contenedor` | 04 pide no importar infraestructura | Es el patrón publicado por el Arquitecto en `docs/contratos.md`; las pantallas solo usan la fachada de casos de uso, nunca repositorios ni `localStorage` directo (grep limpio) | 02 | Observación |
| 3 | Bajo | Ruta `/intervenciones/:id/editar` | Mapa de rutas de 06 no la incluía | Agregada porque 05 exige crear/ver/**editar**/cerrar intervenciones | 06 | Observación |
| 4 | Bajo | `package.json` | Stack obligatorio sin backend | `@prisma/client`/`prisma` presentes desde trabajo previo, **no importados** por `src/` (grep = 0); no se retiraron para no tocar package-lock ajeno | 02 | Pendiente de retiro en el proyecto backend |
| 5 | Bajo | `npm audit` | Sin vulnerabilidades | 1 alta preexistente (solo desarrollo). No se aplicó `npm audit fix` sin aprobación (cambiaría dependencias) | 02 | Pendiente |
| 6 | Medio | Verificación visual en navegador | Probar 375/768/1280 px y consola (07) | Sin runner E2E en el stack autorizado y sin navegador headless en el entorno: revisión por código (tablas `hidden md:block` + tarjetas móviles, estados cubiertos por componente) y `preview` 200. Falta pase manual en dispositivo | 07 | Pendiente (manual) |

## Lista de pruebas que pasaron

- Compilación, lint y `preview` (ver arriba).
- Valores límite 100/85/84/82/80/79/60/59/0 %: banda, derecho y formato `%`.
- Tabla de verdad completa de G ≡ (A∧P)∨T y los 3 casos de generación de alerta.
- Aislamiento RNF1 entre 2 tutores y ceguera de riesgo de la coordinación.
- Unicidad de matrícula/correo, matrícula inmutable, nombre sin dígitos, autoasignación del tutor.
- Simulador: vista previa sin guardar; guardar semana genera alerta y no se filtra al otro tutor.
- Intervención: fecha futura rechazada; ligada a alerta la pasa a seguimiento.
- Sesión: caducidad simulada y cierre limpian el almacenamiento.
- Semilla v2: 14 alertas iniciales generadas por el Motor IA con su bitácora.

## Pendientes y recomendaciones

1. Pase manual en navegador (consola sin errores, 375/768/1280 px, flujo completo del tutor
   con recarga F5) — hallazgo #6.
2. Retirar `@prisma/*` del frontend y resolver el `npm audit` #4/#5 en su proyecto dueño.
3. Si se aprueba un runner E2E, automatizar el flujo del tutor (login → alerta → simulador → intervención → bitácora).
4. La expiración real es de 8 h; en QA se probó con fecha ya vencida, no con espera real.
