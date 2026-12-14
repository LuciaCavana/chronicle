import type { CapituloImportar } from '../components/biblioteca/capitulos/MarcarPaginas'

/**
 * La importación desde PDF en curso de un borrador, guardada en este navegador (IndexedDB, porque
 * el PDF puede pesar cientos de MB y localStorage admite unos pocos). Si se actualiza la pestaña,
 * al volver al borrador se reabre el mismo PDF en el capítulo y la página donde se estaba. El PDF
 * no sale de este navegador. Se borra al cerrar la importación o a los 30 días.
 */
export type SesionImportacion = {
  archivo: Blob
  nombre: string
  /** Capítulos que se estaban revisando en «Marcar en la página». */
  capitulos?: CapituloImportar[]
  /** La revisión estaba abierta (y no solo conservada para retomar). */
  abierta?: boolean
  capituloActual?: string
  pagina?: number
  guardadoEn: number
}

const BASE = 'chronicle-importacion'
const ALMACEN = 'sesiones'
const DURACION_MS = 30 * 24 * 60 * 60 * 1000

function abrirBase(): Promise<IDBDatabase> {
  return new Promise((resolver, rechazar) => {
    if (typeof indexedDB === 'undefined') { rechazar(new Error('Sin IndexedDB')); return }
    const pedido = indexedDB.open(BASE, 1)
    pedido.onupgradeneeded = () => { pedido.result.createObjectStore(ALMACEN) }
    pedido.onsuccess = () => resolver(pedido.result)
    pedido.onerror = () => rechazar(pedido.error)
  })
}

async function operar<T>(modo: IDBTransactionMode, accion: (almacen: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const base = await abrirBase()
  try {
    return await new Promise<T>((resolver, rechazar) => {
      const pedido = accion(base.transaction(ALMACEN, modo).objectStore(ALMACEN))
      pedido.onsuccess = () => resolver(pedido.result)
      pedido.onerror = () => rechazar(pedido.error)
    })
  } finally { base.close() }
}

export async function leerSesion(clave: string): Promise<SesionImportacion | null> {
  try {
    const sesion = await operar<SesionImportacion | undefined>('readonly', a => a.get(clave))
    if (!sesion?.archivo) return null
    if (Date.now() - sesion.guardadoEn > DURACION_MS) { void borrarSesion(clave); return null }
    return sesion
  } catch { return null }
}

// Las escrituras van de a una: dos cambios seguidos no se pisan.
let cola: Promise<void> = Promise.resolve()

/** Guarda la sesión o la actualiza con los cambios (el PDF se guarda una sola vez). */
export function guardarSesion(clave: string, cambios: Partial<SesionImportacion>): Promise<void> {
  cola = cola.then(() => escribir(clave, cambios))
  return cola
}

async function escribir(clave: string, cambios: Partial<SesionImportacion>): Promise<void> {
  try {
    const actual = cambios.archivo ? null : await operar<SesionImportacion | undefined>('readonly', a => a.get(clave))
    if (!cambios.archivo && !actual) return
    const sesion = { ...(actual ?? {}), ...cambios, guardadoEn: Date.now() } as SesionImportacion
    await operar('readwrite', a => a.put(sesion, clave))
  } catch { /* Sin espacio o almacenamiento bloqueado: se sigue sin poder retomar. */ }
}

export function borrarSesion(clave: string): Promise<void> {
  cola = cola.then(async () => { try { await operar('readwrite', a => a.delete(clave)) } catch { /* nada que borrar */ } })
  return cola
}
