import { Award } from 'lucide-react'
import CatalogoVista, { type EntradaCatalogo, type FiltroCatalogo, type Traducir } from '../../components/biblioteca/catalogo/CatalogoVista'
import { Bloque, Chips, Datos, Entrada, Texto } from '../../components/biblioteca/catalogo/piezas'
import { normalizarDote, resumenBeneficio } from '../../lib/dotes'
import { nombreDe, texto, textos } from '../../lib/catalogoDatos'
import type { TranslationKey } from '../../i18n/translations'
import type { Dote } from '../../types/trasfondo'
import type { VersionPublicada } from '../../services/catalogo'

const CATEGORIAS: Record<string, TranslationKey> = { origen: 'catalog.featOrigin', general: 'catalog.featGeneral', epica: 'catalog.featEpic', estilo_combate: 'catalog.featFightingStyle' }
const ORDEN_CATEGORIAS = ['origen', 'general', 'estilo_combate', 'epica']
const textoCategoria = (c: string, t: Traducir) => CATEGORIAS[c] ? t(CATEGORIAS[c]) : c

function armar(versiones: VersionPublicada[], t: Traducir): EntradaCatalogo[] {
  return versiones.flatMap(version => version.contenido.dotes.flatMap((guardada, i) => {
    const nombre = nombreDe(guardada)
    if (!nombre) return []
    const dote = normalizarDote(guardada as unknown as Dote)
    const categoria = texto(dote.categoria)
    const requisitos = textos(dote.requisitos)
    return [{
      clave: `${version.versionId}:${texto(dote.id) || i}`,
      nombre, elemento: guardada, version,
      detalle: [categoria ? textoCategoria(categoria, t) : '', requisitos.join(', '), dote.repetible ? t('catalog.repeatable') : ''].filter(Boolean).join(' · '),
      buscable: dote.beneficios.map(b => b.nombre).join(' '),
      filtros: { categoria, repetible: dote.repetible ? 'si' : 'no' },
    }]
  }))
}

const filtros: FiltroCatalogo[] = [
  { id: 'categoria', etiqueta: 'catalog.category', orden: (a, b) => ORDEN_CATEGORIAS.indexOf(a) - ORDEN_CATEGORIAS.indexOf(b), textoOpcion: textoCategoria },
  { id: 'repetible', etiqueta: 'catalog.repeatable', orden: (a, b) => b.localeCompare(a), textoOpcion: (v, t) => v === 'si' ? t('catalog.yes') : t('catalog.no') },
]

function ficha(e: EntradaCatalogo, t: Traducir) {
  const dote = normalizarDote(e.elemento as unknown as Dote)
  const conjuros = e.version.contenido.conjuros
  const nombreConjuro = (id: string) => nombreDe(conjuros.find(c => texto(c.id) === id) ?? {})
  const listas = textos(dote.seleccionConjuros?.listasPermitidas)
  const fuente = dote.fuente
  return <>
    <Datos filas={[
      [t('catalog.category'), dote.categoria ? textoCategoria(dote.categoria, t) : ''],
      [t('catalog.prerequisite'), textos(dote.requisitos).join(', ')],
      [t('catalog.repeatable'), dote.repetible ? t('catalog.yes') : ''],
      [t('catalog.source'), [texto(fuente?.libro), Number(fuente?.pagina) > 0 ? `${t('catalog.page')} ${fuente?.pagina}` : ''].filter(Boolean).join(' · ')],
    ]}/>
    <Texto valor={dote.descripcion}/>
    {dote.beneficios.length > 0 && <Bloque titulo={t('catalog.benefits')}>
      <div className="catalogo__entradas">{dote.beneficios.map(b => <Entrada key={b.id} nombre={b.nombre || t('catalog.benefit')} descripcion={b.descripcion} nota={resumenBeneficio(b, nombreConjuro)}/>)}</div>
    </Bloque>}
    {listas.length > 0 && <Bloque titulo={t('catalog.spellLists')}><Chips valores={listas}/></Bloque>}
  </>
}

const subtitulo = (e: EntradaCatalogo, t: Traducir) => {
  const dote = normalizarDote(e.elemento as unknown as Dote)
  return [dote.categoria ? textoCategoria(dote.categoria, t) : '', textos(dote.requisitos).length ? `${t('catalog.prerequisite')}: ${textos(dote.requisitos).join(', ')}` : ''].filter(Boolean).join(' · ')
}

export default function CatalogoDotes() {
  return <CatalogoVista titulo="library.feats" subtitulo="catalog.featsSubtitle" icono={Award}
    placeholder="catalog.searchFeats" vacio="catalog.emptyFeats" armar={armar} filtros={filtros} ficha={ficha} subtituloFicha={subtitulo}/>
}
