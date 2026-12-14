import { WandSparkles } from 'lucide-react'
import CatalogoVista, { type EntradaCatalogo, type FiltroCatalogo, type Traducir } from '../../components/biblioteca/catalogo/CatalogoVista'
import { Bloque, Chips, Datos, Texto } from '../../components/biblioteca/catalogo/piezas'
import { datosDeEfecto } from '../../lib/efectosConjuro'
import { nombreDe, texto, textos } from '../../lib/catalogoDatos'
import type { VersionPublicada } from '../../services/catalogo'

const nivelDe = (e: EntradaCatalogo) => Number(e.elemento.nivel ?? 0) || 0
const textoNivel = (nivel: number, t: Traducir) => nivel === 0 ? t('catalog.cantrip') : `${t('catalog.level')} ${nivel}`

function armar(versiones: VersionPublicada[], t: Traducir): EntradaCatalogo[] {
  return versiones.flatMap(version => version.contenido.conjuros.flatMap((conjuro, i) => {
    const nombre = nombreDe(conjuro)
    if (!nombre) return []
    const nivel = Number(conjuro.nivel ?? 0) || 0
    const escuela = texto(conjuro.escuela)
    return [{
      clave: `${version.versionId}:${texto(conjuro.id) || i}`,
      nombre, elemento: conjuro, version,
      detalle: [textoNivel(nivel, t), escuela, conjuro.ritual ? t('catalog.ritual') : '', conjuro.concentracion ? t('catalog.concentration') : ''].filter(Boolean).join(' · '),
      buscable: textos(conjuro.clases).join(' '),
      filtros: { nivel: String(nivel), escuela, clase: textos(conjuro.clases) },
    }]
  }))
}

const filtros: FiltroCatalogo[] = [
  { id: 'nivel', etiqueta: 'catalog.level', orden: (a, b) => Number(a) - Number(b), textoOpcion: (v, t) => textoNivel(Number(v), t) },
  { id: 'escuela', etiqueta: 'catalog.school' },
  { id: 'clase', etiqueta: 'catalog.class' },
]

function ficha(e: EntradaCatalogo, t: Traducir) {
  const c = e.elemento
  const material = texto(c.componenteMaterial)
  const pagina = Number(c.paginaOrigen)
  return <>
    <Datos filas={[
      [t('catalog.castingTime'), texto(c.tiempoLanzamiento)],
      [t('catalog.range'), texto(c.alcance)],
      [t('catalog.components'), texto(c.componentes) ? `${texto(c.componentes)}${material ? ` (${material})` : ''}` : ''],
      [t('catalog.duration'), texto(c.duracion) ? `${c.concentracion ? `${t('catalog.concentration')}, ` : ''}${texto(c.duracion)}` : ''],
      ...datosDeEfecto(c).map(d => [d.etiqueta, d.valor] as [string, string]),
      [t('catalog.source'), [texto(c.libroOrigen), pagina > 0 ? `${t('catalog.page')} ${pagina}` : ''].filter(Boolean).join(' · ')],
    ]}/>
    <Texto valor={c.descripcion}/>
    {textos(c.clases).length > 0 && <Bloque titulo={t('catalog.classes')}><Chips valores={textos(c.clases)}/></Bloque>}
  </>
}

const subtitulo = (e: EntradaCatalogo, t: Traducir) => {
  const nivel = nivelDe(e)
  const escuela = texto(e.elemento.escuela)
  const base = nivel === 0 ? `${t('catalog.cantrip')}${escuela ? ` · ${escuela}` : ''}` : `${t('catalog.spellOfLevel')} ${nivel}${escuela ? ` · ${escuela}` : ''}`
  return `${base}${e.elemento.ritual ? ` (${t('catalog.ritual').toLowerCase()})` : ''}`
}

export default function CatalogoConjuros() {
  return <CatalogoVista titulo="library.spells" subtitulo="catalog.spellsSubtitle" icono={WandSparkles}
    placeholder="catalog.searchSpells" vacio="catalog.emptySpells" armar={armar} filtros={filtros} ficha={ficha} subtituloFicha={subtitulo}/>
}
