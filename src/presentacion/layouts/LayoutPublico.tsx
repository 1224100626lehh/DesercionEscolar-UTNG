import { Outlet } from 'react-router-dom'
import { Icono } from '../ui'

/** Layout público (login): sencillo y centrado. Lo define el agente 06. */
export function LayoutPublico() {
  return (
    <div className="flex min-h-svh flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center gap-2 px-4 py-4 sm:px-6">
        <span className="grid size-8 place-items-center rounded-lg bg-marca-600 text-white">
          <Icono nombre="radar" />
        </span>
        <p className="text-sm font-bold text-tinta-900">Alerta Temprana · UTNG</p>
      </header>
      <main className="grid flex-1 place-items-center px-4 py-8">
        <Outlet />
      </main>
      <footer className="px-4 py-4 text-center text-xs text-tinta-500">
        Fundamentos de IA · Caso C · GTI171 · UTNG
      </footer>
    </div>
  )
}
