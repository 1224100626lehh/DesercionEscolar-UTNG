# Plan del Orquestador — Caso C: Alerta temprana de deserción escolar

> Documento generado por el agente `01-orquestador`. No contiene código: define fases,
> territorios de archivos, contratos compartidos y criterios para avanzar.

## 1. Lectura del Caso C (resumen operativo)

| Elemento del informe | Cómo se traduce en la app |
|---|---|
| Población | Estudiantes de 1.º a 3.º cuatrimestre |
| Ventana | Semanas 1 a 6 del cuatrimestre, cálculo semanal |
| Variables (RF1) | % asistencia, % entregas a tiempo, % promedio del parcial |
| Regla de respaldo | `G ≡ (A ∧ P) ∨ T` (A: asistencia < 70 %, P: ≥ 2 parciales reprobados, T: 3 semanas sin entregar) |
| Alerta (RF2) | Al tutor asignado, con los factores que la originaron |
| Histórico (RF3) | Evolución semana a semana por estudiante |
| Trazabilidad (RF4) | Fecha, variables, umbral aplicado, versión del modelo |
| RNF1 | Cada tutor solo ve a sus estudiantes; coordinador ve todo |
| RNF2 | Explicabilidad en lenguaje claro, sin "caja negra" |
| Ética | Sin etiquetas estigmatizantes; la decisión es siempre del tutor |

### Reglas porcentuales (obligatorias en toda la app)

| Rango | Clasificación | Color sugerido |
|---|---|---|
| 80 % – 100 % | Fuera de riesgo | Verde |
| 60 % – 79 % | Riesgo medio (alerta) | Ámbar |
| 0 % – 59 % | Riesgo alto (alerta prioritaria) | Rojo |
| < 85 % | Sin derecho a evaluación | Aviso adicional |

Todas las constantes viven en `src/dominio/reglas.ts`. Ningún otro archivo escribe los números a mano.

## 2. Fases

| Fase | Agente | Responsable | Estado |
|---|---|---|---|
| 1 | `02-arquitecto` | Equipo | ✅ Entregado (ver `docs/contratos.md`) |
| 2 | `03-ui` | **Gómez Mejía Alma Janet** | ✅ Entregado (catálogo en `src/presentacion/ui/Catalogo.tsx`) |
| 2 | `08-motor-ia` | Orquestador (ejecuta) | ✅ Entregado (`src/infraestructura/motor-ia/motor-riesgo.ts`) |
| 3 | `04-autenticacion` | Orquestador (ejecuta) | ✅ Entregado (`src/presentacion/auth/**`) |
| 3 | `06-navegacion` | Orquestador (ejecuta) | ✅ Entregado (`src/App.tsx`, `layouts/**`, `paginas/**`) |
| 3 | `05-crud` (seguimiento) | Orquestador (ejecuta) | ✅ Entregado (`src/presentacion/seguimiento/**`) |
| 4 | `07-qa` | Orquestador (ejecuta) | ✅ Veredicto en `docs/qa-reporte.md` |

## 3. Territorios de archivos

Cada agente modifica **solo** su territorio. Si necesita algo de otro, lo pide al orquestador.

| Agente | Territorio |
|---|---|
| `02-arquitecto` | `src/dominio/**`, `src/aplicacion/**`, `src/infraestructura/**` (excepto `motor-ia/`), `docs/contratos.md`, `vite.config.ts`, `package.json` |
| `03-ui` | `src/presentacion/ui/**`, `src/index.css`, `index.html` (fuente e iconos) |
| `08-motor-ia` | `src/infraestructura/motor-ia/**` (implementa el contrato `MotorRiesgo`) |
| `04-autenticacion` | `src/presentacion/auth/**` |
| `06-navegacion` | `src/main.tsx`, `src/App.tsx`, `src/presentacion/layouts/**`, `src/presentacion/paginas/**` |
| `05-crud` | `src/presentacion/seguimiento/**` |
| `07-qa` | `docs/qa-reporte.md` (solo lectura del resto) |

## 4. Contratos compartidos

Publicados por el Arquitecto en `docs/contratos.md`. Resumen:

- **Entidades:** `Tutor`, `Estudiante`, `RegistroSemanal`, `Alerta`, `EntradaBitacora`, `Intervencion`.
- **Repositorios:** una interfaz por entidad en `src/dominio/repositorios.ts`.
- **Motor IA:** interfaz `MotorRiesgo` en `src/dominio/motor-riesgo.ts`.
- **Casos de uso:** `src/aplicacion/` — las pantallas solo llaman casos de uso, nunca repositorios directos.
- **Contenedor:** `src/infraestructura/contenedor.ts` entrega todo armado (hoy `localStorage`; mañana API con `VITE_API_URL`).

## 5. Criterios para pasar de fase

- [x] Fase 1 compila sin errores.
- [x] Cada agente entregó su reporte final sin modificar archivos fuera de su territorio.
- [x] Los contratos publicados coinciden con lo implementado.
- [x] Las pantallas nuevas cumplen el estándar de calidad visual, porcentual y ético del Caso C.

> Cierre: las fases 2 (Motor IA), 3 (auth + navegación + seguimiento) y 4 (QA) se
> ejecutaron completas; el detalle de contratos ampliados está en `docs/contratos.md`
> y el veredicto de QA en `docs/qa-reporte.md`.
