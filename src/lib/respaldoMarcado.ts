import type { Zona } from './zonasPdf'

/**
 * Lo marcado y corregido en «Marcar en la página», guardado en este navegador por capítulo.
 * Así, si se actualiza la pestaña o se cierra la importación antes de agregar al libro, al volver
 * a abrir el mismo PDF y el mismo capítulo se recupera todo. El texto de las páginas no se guarda:
 * se vuelve a leer del PDF. Las copias se borran solas a los 30 días.
 */
const PREFIJO = 'chronicle:marcado:'
const VERSION = 1
const DURACION_MS = 30 * 24 * 60 * 60 * 1000

export type MarcadoGuardado = {
  zonas: Zona[]
  revisadas: number[]
  delLibro: Record<string, string[]>
  cargarTexto: Record<string, boolean>
  agregado: boolean
  /** Id del capítulo ya agregado al libro (para actualizarlo en vez de duplicarlo). */
  capituloId?: string
}
type Copia = MarcadoGuardado & { v: number; guardadoEn: number }

function almacen(): Storage | null {
  try { return window.localStorage } catch { return null }
}

/** Mismo PDF (por nombre) y mismo capítulo (título y páginas). */
export const claveMarcado = (archivo: string, titulo: string, desde: number, hasta: number) =>
  `${PREFIJO}${archivo}|${titulo}|${desde}-${hasta}`

function limpiarVencidas(s: Storage) {
  const ahora = Date.now()
  for (let i = s.length - 1; i >= 0; i--) {
    const clave = s.key(i)
    if (!clave?.startsWith(PREFIJO)) continue
    try {
      const c = JSON.parse(s.getItem(clave) ?? 'null') as Partial<Copia> | null
      if (c?.v !== VERSION || !(ahora - Number(c.guardadoEn) < DURACION_MS)) s.removeItem(clave)
    } catch { s.removeItem(clave) }
  }
}

export function leerMarcado(clave: string): MarcadoGuardado | null {
  const s = almacen()
  if (!s) return null
  limpiarVencidas(s)
  try {
    const c = JSON.parse(s.getItem(clave) ?? 'null') as Copia | null
    return c && c.v === VERSION && Array.isArray(c.zonas) && c.zonas.length ? c : null
  } catch { return null }
}

export function guardarMarcado(clave: string, datos: MarcadoGuardado) {
  try {
    almacen()?.setItem(clave, JSON.stringify({ ...datos, v: VERSION, guardadoEn: Date.now() } satisfies Copia))
  } catch { /* Sin espacio o almacenamiento bloqueado: se sigue trabajando sin copia. */ }
}

export function borrarMarcado(clave: string) {
  try { almacen()?.removeItem(clave) } catch { /* nada que borrar */ }
}
