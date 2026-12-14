import type { TranslationKey } from '../i18n/translations'

export type Miga = { etiqueta: TranslationKey; ruta?: string }

const BIBLIOTECA: Miga = { etiqueta: 'sidebar.library', ruta: '/biblioteca' }
const LIBROS: Miga = { etiqueta: 'sidebar.books', ruta: '/biblioteca/libros' }
const REVISION: Miga = { etiqueta: 'sidebar.review', ruta: '/administracion/revision' }

/** Catálogos de la Biblioteca, en el orden del menú. */
export const CATALOGOS: { id: SeccionCatalogo; ruta: string; etiqueta: TranslationKey }[] = [
  { id: 'especies', ruta: '/biblioteca/especies', etiqueta: 'sidebar.species' },
  { id: 'clases', ruta: '/biblioteca/clases', etiqueta: 'sidebar.classes' },
  { id: 'trasfondos', ruta: '/biblioteca/trasfondos', etiqueta: 'sidebar.backgrounds' },
  { id: 'dotes', ruta: '/biblioteca/dotes', etiqueta: 'sidebar.feats' },
  { id: 'conjuros', ruta: '/biblioteca/conjuros', etiqueta: 'sidebar.spells' },
  { id: 'criaturas', ruta: '/biblioteca/criaturas', etiqueta: 'sidebar.monsters' },
  { id: 'objetos', ruta: '/biblioteca/objetos', etiqueta: 'sidebar.items' },
  { id: 'caracteristicas', ruta: '/biblioteca/caracteristicas', etiqueta: 'sidebar.features' },
]

/** Ruta de navegación (migas) según la URL actual. La última miga es la página actual. */
export function migasDeRuta(pathname: string): Miga[] {
  const p = pathname.replace(/\/+$/, '') || '/'
  if (p === '/biblioteca') return [{ etiqueta: 'sidebar.library' }]
  const catalogo = CATALOGOS.find(c => p === c.ruta)
  if (catalogo) return [BIBLIOTECA, { etiqueta: catalogo.etiqueta }]
  if (p === '/administracion/revision') return [{ etiqueta: 'sidebar.review' }]
  if (p === '/biblioteca/libros') return [BIBLIOTECA, { etiqueta: 'sidebar.books' }]
  if (p.startsWith('/biblioteca/libros/leer-borrador/')) return [BIBLIOTECA, LIBROS, { etiqueta: 'crumb.draftPreview' }]
  if (p.startsWith('/biblioteca/libros/leer/')) return [BIBLIOTECA, LIBROS, { etiqueta: 'crumb.reader' }]
  if (p.startsWith('/biblioteca/libros/revision/')) return [REVISION, { etiqueta: 'crumb.review' }]
  if (p === '/biblioteca/libros/editor') return [BIBLIOTECA, LIBROS, { etiqueta: 'crumb.engine' }]
  if (p === '/biblioteca/libros/nueva-propuesta') return [BIBLIOTECA, LIBROS, { etiqueta: 'crumb.newProposal' }]
  if (p.startsWith('/biblioteca/libros/editar-')) return [BIBLIOTECA, LIBROS, { etiqueta: 'crumb.editProposal' }]
  return []
}

/** Qué entrada del menú corresponde a la URL actual. */
export type SeccionCatalogo = 'especies' | 'clases' | 'trasfondos' | 'dotes' | 'conjuros' | 'criaturas' | 'objetos' | 'caracteristicas'
export type SeccionMenu = 'inicio' | 'biblioteca' | 'libros' | SeccionCatalogo | 'revision' | 'administracion' | null

export function seccionActual(pathname: string): SeccionMenu {
  const p = pathname.replace(/\/+$/, '') || '/'
  if (p === '/home') return 'inicio'
  if (p === '/administracion/revision' || p.startsWith('/biblioteca/libros/revision/')) return 'revision'
  if (p === '/administracion') return 'administracion'
  if (p.startsWith('/biblioteca/libros')) return 'libros'
  const catalogo = CATALOGOS.find(c => p.startsWith(c.ruta))
  if (catalogo) return catalogo.id
  if (p === '/biblioteca') return 'biblioteca'
  return null
}
