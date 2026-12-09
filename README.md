# Alerta Temprana de Deserción Escolar · UTNG (Caso C)

Aplicación web autocontenida (100 % frontend, sin servidor) que calcula semanalmente
(semanas 1 a 6) el porcentaje de cumplimiento académico de estudiantes de 1.º a 3.º
cuatrimestre y alerta a su tutor asignado — con factores explicables — cuando el
porcentaje cae en **riesgo medio (60 %–79 %)** o **riesgo alto (0 %–59 %)**. El derecho
a evaluación exige **85 % de asistencia** y es un indicador independiente de la banda.

Todo se expresa en **porcentajes (0 %–100 %)**, nunca en puntos.

## Arranque

```bash
npm install
npm run dev      # desarrollo
npm run build    # producción (tsc + vite build)
npm run lint
npm run preview  # sirve el build en http://localhost:4173
```

El catálogo de componentes del sistema de diseño está en `/catalogo`.

## Cuentas de demostración (localStorage)

La contraseña de prueba de las tres cuentas es **`tutor2026`**
(solo demo local; en la app nunca se muestra).

| Correo | Rol | Qué ve |
|---|---|---|
| `laura.ramirez@utng.edu.mx` | Tutora | Sus 6 estudiantes: porcentajes, bandas, alertas, simulador e intervenciones |
| `carlos.mendoza@utng.edu.mx` | Tutor | Sus 6 estudiantes (para probar el aislamiento por tutor) |
| `coordinacion@utng.edu.mx` | Coordinación | Tutores, lista sin riesgo, bitácora RF4 |

## Stack obligatorio

React 19.3.1 · Vite 8.4.0 · React Router · Tailwind v4 · Animate.css ·
Plus Jakarta Sans + Material Symbols (Google Fonts) · persistencia en `localStorage`.

Arquitectura por capas en `src/`: `dominio/` (reglas porcentuales, entidades,
contratos), `aplicacion/` (casos de uso), `infraestructura/` (localStorage/semilla,
cliente API opcional con `VITE_API_URL`, Motor IA) y `presentacion/`
(auth, layouts, páginas, módulos de seguimiento y UI).

## Reglas de negocio

| Porcentaje global | Clasificación |
|---|---|
| 80 %–100 % | Fuera de riesgo |
| 60 %–79 % | Riesgo medio (alerta) |
| 0 %–59 % | Riesgo alto (alerta prioritaria) |

- Porcentaje global del Motor IA: asistencia 40 % + entregas a tiempo 30 % + promedio del parcial 30 %.
- Derecho a evaluación: asistencia ≥ **85 %**, independiente de la banda (82 % está fuera de riesgo pero sin derecho).
- Regla de respaldo: **G ≡ (A ∧ P) ∨ T** — A: asistencia < 70 % · P: ≥ 2 parciales reprobados · T: 3 semanas sin entregar.
- Un estudiante sin semanas capturadas queda en **«Sin registros»**: un campo vacío nunca es 0 %.
- Cada tutor solo ve a sus estudiantes asignados (RNF1); la coordinación ve la lista sin porcentajes ni bandas.
- Reportes en `docs/plan-orquestador.md`, `docs/contratos.md` y `docs/qa-reporte.md`.
