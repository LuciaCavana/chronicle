import type { Registro } from '../services/catalogo'
import { leerEfectos, resumenEfecto } from './efectosEspecie'
import { leerConjurosDe, resumenConjuros } from './conjurosOtorgados'

/** Lectura segura de los datos de las fichas de los catálogos (vienen de la base en cualquier forma). */
export const esObjeto = (v: unknown): v is Registro => typeof v === 'object' && v !== null && !Array.isArray(v)
export const lista = (v: unknown): Registro[] => Array.isArray(v) ? v.filter(esObjeto) : []
export const texto = (v: unknown): string => typeof v === 'string' ? v.trim() : typeof v === 'number' ? String(v) : ''
export const textos = (v: unknown): string[] => Array.isArray(v) ? v.map(texto).filter(Boolean) : []
export const objeto = (v: unknown): Registro => esObjeto(v) ? v : {}
export const nombreDe = (v: Registro, respaldo = ''): string => texto(v.nombre) || texto(v.titulo) || respaldo

const ENTIDADES: Record<string, string> = { '&nbsp;': ' ', '&amp;': '&', '&lt;': '<', '&gt;': '>', '&quot;': '"', '&#39;': "'" }
/**
 * Párrafos de una descripción guardada por el editor (HTML simple). Nunca se interpreta el HTML:
 * se quitan las etiquetas y se respetan los cortes de párrafo y de renglón.
 */
export function parrafos(valor: unknown): string[] {
  const crudo = texto(valor)
  if (!crudo) return []
  return crudo
    .replace(/<\s*br\s*\/?>/gi, '\n')
    .replace(/<\/\s*(p|li|h[1-6]|div)\s*>/gi, '\n\n')
    .replace(/<\s*li[^>]*>/gi, '• ')
    .replace(/<[^>]*>/g, '')
    .replace(/&(nbsp|amp|lt|gt|quot|#39);/g, m => ENTIDADES[m] ?? m)
    .split(/\n{2,}/)
    .map(p => p.replace(/[ \t]+/g, ' ').trim())
    .filter(Boolean)
}


/** Lo que otorga un rasgo o beneficio: «Visión en la oscuridad: 120 pies · Conjuros: Fuego feérico». */
export function otorgaTexto(elemento: Registro, conjurosLibro: Registro[], conNivel = true): string {
  const buscar = (id: string) => conjurosLibro.find(c => texto(c.id) === id)
  return [
    ...leerEfectos(elemento.efectos).map(resumenEfecto),
    ...leerConjurosDe(elemento).map(o => `Conjuros${conNivel && o.nivelRequerido > 1 ? ` (nivel ${o.nivelRequerido})` : ''}: ${resumenConjuros(o,
      id => texto(buscar(id)?.nombre),
      id => { const n = Number(buscar(id)?.nivel); return Number.isFinite(n) ? n : undefined })}`),
  ].filter(Boolean).join(' · ')
}
