import { useState, type FormEvent, type ReactNode } from 'react'
import type { Factor } from '../../dominio/entidades'
import { ErrorValidacion } from '../../dominio/errores'
import { clasificarRiesgo, type NivelRiesgo } from '../../dominio/reglas'
import { REGLAS_INTERVENCION, REGLAS_REGISTRO_SEMANAL, validarFormulario } from '../../dominio/reglas-campos'
import {
  AnilloPorcentaje,
  AreaTexto,
  Aviso,
  AvisoEvaluacion,
  BarraPorcentaje,
  Boton,
  CampoTexto,
  Cargando,
  EstadoError,
  EstadoVacio,
  Esqueleto,
  Icono,
  InsigniaRiesgo,
  ListaFactores,
  Modal,
  Selector,
  Tarjeta,
} from '.'

/**
 * Catálogo de componentes del agente 03-ui.
 * Todos los valores son DATOS DE EJEMPLO para mostrar estados; el cálculo real lo hace el Motor IA (08).
 */

const EJEMPLOS: { nombre: string; matricula: string; grupo: string; porcentaje: number; asistencia: number }[] = [
  { nombre: 'Andrea Luna Torres', matricula: '1224100001', grupo: 'GTI111', porcentaje: 92, asistencia: 95 },
  { nombre: 'Elena Paredes Gil', matricula: '1224100005', grupo: 'GTI121', porcentaje: 74.5, asistencia: 92 },
  { nombre: 'Bruno Castillo Ruiz', matricula: '1224100002', grupo: 'GTI111', porcentaje: 63, asistencia: 68 },
  { nombre: 'Diego Navarro Sol', matricula: '1224100004', grupo: 'GTI121', porcentaje: 38.3, asistencia: 55 },
]

const FACTORES_EJEMPLO: Factor[] = [
  { variable: 'entregas', valor: 10, peso: 0.48, descripcion: 'Entregas a tiempo en la plataforma' },
  { variable: 'asistencia', valor: 55, peso: 0.34, descripcion: 'Asistencia acumulada' },
  { variable: 'promedioParcial', valor: 45, peso: 0.18, descripcion: 'Promedio del primer parcial' },
]

const COLORES = [
  ['marca-600', 'bg-marca-600', 'Primario'],
  ['tinta-900', 'bg-tinta-900', 'Títulos'],
  ['tinta-500', 'bg-tinta-500', 'Ayuda'],
  ['tinta-100', 'bg-tinta-100', 'Fondos suaves'],
  ['exito-500', 'bg-exito-500', 'Fuera de riesgo · 80–100 %'],
  ['aviso-500', 'bg-aviso-500', 'Riesgo medio · 60–79 %'],
  ['peligro-500', 'bg-peligro-500', 'Riesgo alto · 0–59 %'],
] as const

function Seccion({ id, titulo, descripcion, children }: { id: string; titulo: string; descripcion: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24">
      <div className="mb-4">
        <h2 className="text-xl">{titulo}</h2>
        <p className="mt-1 text-sm text-tinta-500">{descripcion}</p>
      </div>
      {children}
    </section>
  )
}

export function Catalogo() {
  const [modalAbierto, setModalAbierto] = useState(false)
  const [errores, setErrores] = useState<Record<string, string>>({})
  const [guardando, setGuardando] = useState(false)
  const [estadoDemo, setEstadoDemo] = useState<'cargando' | 'vacio' | 'error'>('cargando')
  const [datos, setDatos] = useState({ semana: '3', asistencia: '', entregas: '120', promedioParcial: '64', parcialesReprobados: '1', semanasSinEntregar: '' })
  const [intervencion, setIntervencion] = useState({ tipo: '', nota: '' })
  const [erroresModal, setErroresModal] = useState<Record<string, string>>({})
  const [exito, setExito] = useState(false)

  function validar(e: FormEvent) {
    e.preventDefault()
    setExito(false)
    try {
      validarFormulario(REGLAS_REGISTRO_SEMANAL, datos)
      setErrores({})
      setGuardando(true)
      setTimeout(() => {
        setGuardando(false)
        setExito(true)
      }, 900)
    } catch (err) {
      if (err instanceof ErrorValidacion) setErrores(err.campos)
    }
  }

  function guardarIntervencion() {
    try {
      validarFormulario(REGLAS_INTERVENCION, intervencion)
      setErroresModal({})
      setModalAbierto(false)
      setIntervencion({ tipo: '', nota: '' })
    } catch (err) {
      if (err instanceof ErrorValidacion) setErroresModal(err.campos)
    }
  }

  const campo = (nombre: keyof typeof datos) => ({
    regla: REGLAS_REGISTRO_SEMANAL[nombre],
    value: datos[nombre],
    error: errores[nombre],
    onChange: (e: { target: { value: string } }) => setDatos({ ...datos, [nombre]: e.target.value }),
  })

  return (
    <div className="min-h-svh">
      {/* Encabezado */}
      <header className="sticky top-0 z-30 border-b border-tinta-200 bg-white/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 sm:px-6">
          <span className="grid size-9 place-items-center rounded-xl bg-marca-600 text-white">
            <Icono nombre="radar" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-tinta-900">Alerta Temprana · UTNG</p>
            <p className="truncate text-xs text-tinta-500">Catálogo de componentes — agente 03-ui</p>
          </div>
          <nav className="ml-auto hidden gap-1 md:flex" aria-label="Secciones del catálogo">
            {[
              ['tokens', 'Tokens'],
              ['botones', 'Botones'],
              ['campos', 'Campos'],
              ['riesgo', 'Riesgo'],
              ['estados', 'Estados'],
            ].map(([id, texto]) => (
              <a key={id} href={`#${id}`} className="rounded-lg px-3 py-1.5 text-sm font-medium text-tinta-600 hover:bg-tinta-100 hover:text-tinta-900">
                {texto}
              </a>
            ))}
          </nav>
        </div>
      </header>

      <main className="mx-auto flex max-w-6xl flex-col gap-14 px-4 py-10 sm:px-6">
        <div className="animate__animated animate__fadeIn">
          <p className="text-sm font-semibold text-marca-600">Sistema de diseño</p>
          <h1 className="mt-1 text-3xl sm:text-4xl">Componentes del Sistema de Alerta Temprana</h1>
          <p className="mt-3 max-w-2xl text-tinta-500">
            Todas las pantallas usan estas piezas. Los porcentajes y colores salen de las reglas del dominio:
            80–100 % fuera de riesgo, 60–79 % riesgo medio, 0–59 % riesgo alto y menos de 85 % de asistencia sin derecho a
            evaluación.
          </p>
          <Aviso tipo="info" className="mt-5 max-w-2xl">
            Los datos de esta página son de ejemplo. El cálculo real lo hará el Motor IA (agente 08).
          </Aviso>
        </div>

        {/* Tokens */}
        <Seccion id="tokens" titulo="Tokens" descripcion="Colores, tipografía Plus Jakarta Sans e iconos Material Symbols.">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
            {COLORES.map(([nombre, clase, uso]) => (
              <div key={nombre} className="overflow-hidden rounded-2xl border border-tinta-200 bg-white">
                <div className={`h-16 ${clase}`} />
                <div className="p-3">
                  <p className="text-xs font-bold text-tinta-900">{nombre}</p>
                  <p className="mt-0.5 text-[11px] leading-tight text-tinta-500">{uso}</p>
                </div>
              </div>
            ))}
          </div>
          <Tarjeta className="mt-4">
            <div className="flex flex-col gap-2">
              <p className="text-3xl font-extrabold text-tinta-900">Título 800 · Aa</p>
              <p className="text-lg font-semibold text-tinta-900">Subtítulo 600</p>
              <p>Texto de cuerpo 400 — Plus Jakarta Sans.</p>
              <p className="text-sm text-tinta-500">Texto de ayuda 400 pequeño.</p>
              <div className="mt-2 flex flex-wrap gap-3 text-2xl text-tinta-600">
                {['school', 'notifications', 'person_search', 'monitoring', 'history', 'lock'].map((i) => (
                  <Icono key={i} nombre={i} etiqueta={i} />
                ))}
              </div>
            </div>
          </Tarjeta>
        </Seccion>

        {/* Botones */}
        <Seccion id="botones" titulo="Botones" descripcion="Cuatro variantes, dos tamaños y estados de carga y deshabilitado.">
          <Tarjeta>
            <div className="flex flex-col gap-5">
              <div className="flex flex-wrap items-center gap-3">
                <Boton icono="add">Registrar semana</Boton>
                <Boton variante="secundario" icono="download">
                  Exportar
                </Boton>
                <Boton variante="fantasma" icono="filter_list">
                  Filtrar
                </Boton>
                <Boton variante="peligro" icono="logout">
                  Cerrar sesión
                </Boton>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <Boton tamano="sm">Pequeño</Boton>
                <Boton tamano="sm" variante="secundario" iconoDerecha="arrow_forward">
                  Ver detalle
                </Boton>
                <Boton cargando>Guardando</Boton>
                <Boton disabled>Deshabilitado</Boton>
              </div>
            </div>
          </Tarjeta>
        </Seccion>

        {/* Campos */}
        <Seccion
          id="campos"
          titulo="Campos de formulario"
          descripcion="Se configuran con las reglas del dominio. Pulsa “Validar” para ver los mensajes de error reales."
        >
          <Tarjeta titulo="Registro semanal" descripcion="Formulario de ejemplo con REGLAS_REGISTRO_SEMANAL">
            <form onSubmit={validar} noValidate className="flex flex-col gap-5">
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                <CampoTexto {...campo('semana')} icono="calendar_month" />
                <CampoTexto {...campo('asistencia')} ayuda="Porcentaje acumulado de la semana 1 a la actual" />
                <CampoTexto {...campo('entregas')} />
                <CampoTexto {...campo('promedioParcial')} ayuda="Calificación 0–10 × 10" />
                <CampoTexto {...campo('parcialesReprobados')} />
                <CampoTexto {...campo('semanasSinEntregar')} />
              </div>
              {exito && (
                <Aviso tipo="exito" titulo="Datos válidos" alCerrar={() => setExito(false)}>
                  El formulario pasó todas las reglas del dominio.
                </Aviso>
              )}
              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <Boton
                  variante="secundario"
                  onClick={() => {
                    setErrores({})
                    setExito(false)
                  }}
                >
                  Limpiar errores
                </Boton>
                <Boton type="submit" icono="task_alt" cargando={guardando}>
                  Validar
                </Boton>
              </div>
            </form>
          </Tarjeta>
        </Seccion>

        {/* Riesgo */}
        <Seccion id="riesgo" titulo="Porcentajes y riesgo" descripcion="Indicadores, insignias y explicabilidad de la alerta (RNF2).">
          <div className="grid gap-4 lg:grid-cols-3">
            <Tarjeta titulo="Anillos" descripcion="Resumen por estudiante">
              <div className="flex flex-wrap justify-around gap-4">
                <AnilloPorcentaje valor={92} etiqueta="Cumplimiento" />
                <AnilloPorcentaje valor={71} etiqueta="Cumplimiento" />
                <AnilloPorcentaje valor={38.3} etiqueta="Cumplimiento" />
              </div>
            </Tarjeta>
            <Tarjeta titulo="Barras" descripcion="Por variable">
              <div className="flex flex-col gap-4">
                <BarraPorcentaje valor={95} etiqueta="Asistencia" />
                <BarraPorcentaje valor={66} etiqueta="Entregas a tiempo" />
                <BarraPorcentaje valor={45} etiqueta="Promedio del parcial" />
              </div>
            </Tarjeta>
            <Tarjeta titulo="Insignias" descripcion="Siempre con texto e icono">
              <div className="flex flex-col items-start gap-3">
                {(['fuera_de_riesgo', 'riesgo_medio', 'riesgo_alto'] as NivelRiesgo[]).map((n) => (
                  <InsigniaRiesgo key={n} nivel={n} />
                ))}
                <AvisoEvaluacion asistencia={78} />
              </div>
            </Tarjeta>
          </div>

          <div className="mt-4 grid gap-4 lg:grid-cols-5">
            {/* Lista responsive: tarjetas en móvil, filas en escritorio (sin tablas en móvil) */}
            <Tarjeta titulo="Mis estudiantes" descripcion="Semana 3 · datos de ejemplo" sinRelleno className="lg:col-span-3">
              <ul className="divide-y divide-tinta-100">
                {EJEMPLOS.map((e, i) => (
                  <li
                    key={e.matricula}
                    className="animate__animated animate__fadeInUp flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center"
                    style={{ animationDelay: `${i * 60}ms` }}
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3">
                      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-marca-50 text-sm font-bold text-marca-700">
                        {e.nombre
                          .split(' ')
                          .slice(0, 2)
                          .map((p) => p[0])
                          .join('')}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-tinta-900">{e.nombre}</p>
                        <p className="text-xs text-tinta-500">
                          {e.matricula} · {e.grupo}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                      <BarraPorcentaje valor={e.porcentaje} className="w-28" />
                      <span className="w-14 text-right text-sm font-bold text-tinta-900 tabular-nums">{e.porcentaje} %</span>
                      <InsigniaRiesgo nivel={clasificarRiesgo(e.porcentaje)} />
                      <AvisoEvaluacion asistencia={e.asistencia} />
                    </div>
                  </li>
                ))}
              </ul>
            </Tarjeta>

            <Tarjeta
              titulo="¿Por qué esta alerta?"
              descripcion="Diego Navarro Sol · semana 3"
              className="lg:col-span-2"
              acciones={<InsigniaRiesgo nivel="riesgo_alto" />}
            >
              <ListaFactores factores={FACTORES_EJEMPLO} />
              <div className="mt-4 rounded-xl bg-tinta-50 p-3 text-xs text-tinta-600">
                <p className="font-semibold text-tinta-900">Regla de respaldo: G ≡ (A ∧ P) ∨ T</p>
                <p className="mt-1">A = verdadera · P = verdadera · T = verdadera → se genera alerta</p>
              </div>
              <Boton className="mt-4" anchoCompleto icono="edit_note" onClick={() => setModalAbierto(true)}>
                Registrar intervención
              </Boton>
            </Tarjeta>
          </div>
        </Seccion>

        {/* Estados */}
        <Seccion id="estados" titulo="Estados" descripcion="Toda pantalla debe tener carga, vacío y error.">
          <div className="mb-4 inline-flex rounded-xl border border-tinta-200 bg-white p-1" role="tablist" aria-label="Estado de ejemplo">
            {(['cargando', 'vacio', 'error'] as const).map((s) => (
              <button
                key={s}
                type="button"
                role="tab"
                aria-selected={estadoDemo === s}
                onClick={() => setEstadoDemo(s)}
                className={`rounded-lg px-4 py-1.5 text-sm font-semibold capitalize transition-colors ${
                  estadoDemo === s ? 'bg-marca-600 text-white' : 'text-tinta-600 hover:bg-tinta-100'
                }`}
              >
                {s === 'vacio' ? 'Vacío' : s}
              </button>
            ))}
          </div>
          <div className="grid gap-4 md:grid-cols-2">
            <Tarjeta key={estadoDemo}>
              {estadoDemo === 'cargando' && <Cargando texto="Calculando porcentajes de la semana…" />}
              {estadoDemo === 'vacio' && (
                <EstadoVacio
                  icono="notifications_off"
                  titulo="Sin alertas esta semana"
                  descripcion="Ninguno de tus estudiantes está por debajo del 80 %."
                />
              )}
              {estadoDemo === 'error' && <EstadoError alReintentar={() => setEstadoDemo('cargando')} />}
            </Tarjeta>
            <Tarjeta titulo="Esqueleto de carga">
              <Esqueleto lineas={5} />
            </Tarjeta>
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <Aviso tipo="exito" titulo="Intervención registrada">Se guardó en la bitácora.</Aviso>
            <Aviso tipo="advertencia" titulo="Semana incompleta">Faltan 2 registros de asistencia.</Aviso>
            <Aviso tipo="error" titulo="No se pudo guardar">Revisa tu conexión e intenta de nuevo.</Aviso>
            <Aviso tipo="info">Las alertas solo las ve el tutor asignado.</Aviso>
          </div>
        </Seccion>
      </main>

      <footer className="border-t border-tinta-200 py-6 text-center text-xs text-tinta-500">
        Fundamentos de IA · Caso C · GTI171 · UTNG
      </footer>

      <Modal
        abierto={modalAbierto}
        alCerrar={() => {
          setModalAbierto(false)
          setErroresModal({})
        }}
        titulo="Registrar intervención"
        descripcion="La decisión es tuya: el sistema solo registra lo que hiciste."
        pie={
          <>
            <Boton variante="secundario" onClick={() => setModalAbierto(false)}>
              Cancelar
            </Boton>
            <Boton icono="save" onClick={guardarIntervencion}>
              Guardar
            </Boton>
          </>
        }
      >
        <div className="flex flex-col gap-4 pb-2">
          <Selector
            regla={REGLAS_INTERVENCION.tipo}
            value={intervencion.tipo}
            error={erroresModal.tipo}
            onChange={(e) => setIntervencion({ ...intervencion, tipo: e.target.value })}
          />
          <AreaTexto
            regla={REGLAS_INTERVENCION.nota}
            value={intervencion.nota}
            error={erroresModal.nota}
            placeholder="Ej. Platicamos sobre sus entregas atrasadas y acordamos…"
            onChange={(e) => setIntervencion({ ...intervencion, nota: e.target.value })}
          />
        </div>
      </Modal>
    </div>
  )
}
