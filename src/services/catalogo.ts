import { supabase } from '../lib/supabase'

/**
 * Contenido de los libros publicados, por versión (idioma), para los catálogos de la Biblioteca.
 * Se pide una sola vez y se comparte entre catálogos durante unos minutos: pasar de Especies a
 * Dotes no vuelve a consultar la base.
 */
export type Registro = Record<string, unknown>
export type CategoriaCatalogo = 'especies' | 'clases' | 'subclases' | 'objetos' | 'conjuros' | 'dotes' | 'trasfondos' | 'criaturas' | 'caracteristicas'

export type VersionPublicada = {
  libroId: string
  versionId: string
  codigo: string
  titulo: string
  idioma: string
  /** Elementos por categoría (solo las categorías activas del libro). */
  contenido: Record<CategoriaCatalogo, Registro[]>
}

const CATEGORIAS: CategoriaCatalogo[] = ['especies', 'clases', 'subclases', 'objetos', 'conjuros', 'dotes', 'trasfondos', 'criaturas', 'caracteristicas']
/** Categorías guardadas dentro de contenido_extra (las demás tienen columna propia). */
const EN_EXTRA = new Set<CategoriaCatalogo>(['dotes', 'trasfondos', 'criaturas', 'caracteristicas'])
const VIGENCIA_MS = 5 * 60 * 1000

const esObjeto = (v: unknown): v is Registro => typeof v === 'object' && v !== null && !Array.isArray(v)
const lista = (v: unknown): Registro[] => Array.isArray(v) ? v.filter(esObjeto) : []
const texto = (v: unknown) => typeof v === 'string' ? v : typeof v === 'number' ? String(v) : ''

let cache: { momento: number; promesa: Promise<VersionPublicada[]> } | null = null

async function consultar(): Promise<VersionPublicada[]> {
  const { data, error } = await supabase.from('libros')
    .select('id,codigo,libro_versiones(id,idioma,titulo,categorias,especies,conjuros,clases,subclases,objetos,contenido_extra)')
    .eq('estado', 'publicado')
  if (error) throw error
  const versiones: VersionPublicada[] = []
  for (const libro of data ?? []) {
    for (const v of (libro.libro_versiones ?? []) as Registro[]) {
      const extra = esObjeto(v.contenido_extra) ? v.contenido_extra : {}
      const activas = Array.isArray(v.categorias) ? v.categorias.filter((c): c is string => typeof c === 'string') : []
      const contenido = {} as Record<CategoriaCatalogo, Registro[]>
      for (const categoria of CATEGORIAS) {
        const valor = lista(EN_EXTRA.has(categoria) ? extra[categoria] : v[categoria])
        // Igual que en el lector: una categoría desactivada no se muestra. Los libros viejos sin
        // lista de categorías muestran todo lo que tengan.
        const activa = activas.length === 0 || activas.includes(categoria)
          || (categoria === 'subclases' && activas.includes('clases'))
          // En el editor, maestrías, propiedades de armas y monedas son la categoría «Características» (id «otras»).
          || (categoria === 'caracteristicas' && activas.includes('otras'))
        contenido[categoria] = activa ? valor : []
      }
      versiones.push({
        libroId: String(libro.id), versionId: texto(v.id), codigo: texto(libro.codigo),
        titulo: texto(v.titulo), idioma: texto(v.idioma), contenido,
      })
    }
  }
  return versiones
}

/** Versiones publicadas con su contenido. Reintenta si la consulta anterior falló. */
export function cargarContenidoPublicado(): Promise<VersionPublicada[]> {
  if (cache && Date.now() - cache.momento < VIGENCIA_MS) return cache.promesa
  const promesa = consultar()
  cache = { momento: Date.now(), promesa }
  promesa.catch(() => { if (cache?.promesa === promesa) cache = null })
  return promesa
}
