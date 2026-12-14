import { Skull } from 'lucide-react'
import CatalogoVista, { type EntradaCatalogo, type FiltroCatalogo, type Traducir } from '../../components/biblioteca/catalogo/CatalogoVista'
import { Bloque, Entrada, Texto } from '../../components/biblioteca/catalogo/piezas'
import { lista, nombreDe, objeto, texto } from '../../lib/catalogoDatos'
import type { TranslationKey } from '../../i18n/translations'
import type { Registro, VersionPublicada } from '../../services/catalogo'

const CARACTERISTICAS: [string, TranslationKey][] = [
  ['fuerza', 'catalog.abStr'], ['destreza', 'catalog.abDex'], ['constitucion', 'catalog.abCon'],
  ['inteligencia', 'catalog.abInt'], ['sabiduria', 'catalog.abWis'], ['carisma', 'catalog.abCha'],
]
const SECCIONES: [string, TranslationKey][] = [
  ['rasgos', 'catalog.secTraits'], ['acciones', 'catalog.secActions'], ['acciones_adicionales', 'catalog.secBonusActions'],
  ['reacciones', 'catalog.secReactions'], ['acciones_legendarias', 'catalog.secLegendary'], ['acciones_guarida', 'catalog.secLair'],
  ['efectos_regionales', 'catalog.secRegional'],
]

/** «1/4» → 0,25; para ordenar los valores de desafío. */
const valorDesafio = (v: string) => { const [a, b] = v.split('/').map(Number); return b ? a / b : Number(a) || 0 }
const modificador = (puntuacion: number) => { const m = Math.floor((puntuacion - 10) / 2); return m >= 0 ? `+${m}` : String(m) }
const conNotas = (v: unknown) => { const o = objeto(v); return [texto(o.valor), texto(o.notas) ? `(${texto(o.notas)})` : ''].filter(Boolean).join(' ') }
/** «Bestia Grande», «Infernal (diablo) Mediano». */
const tipoCompleto = (c: Registro) => [texto(c.tipo) ? `${texto(c.tipo)}${texto(c.subtipo) ? ` (${texto(c.subtipo)})` : ''}` : '', texto(c.tamano)].filter(Boolean).join(' ')

function armar(versiones: VersionPublicada[], t: Traducir): EntradaCatalogo[] {
  return versiones.flatMap(version => version.contenido.criaturas.flatMap((criatura, i) => {
    const nombre = nombreDe(criatura)
    if (!nombre) return []
    const desafio = texto(criatura.desafio)
    return [{
      clave: `${version.versionId}:${texto(criatura.id) || i}`,
      nombre, elemento: criatura, version,
      detalle: [tipoCompleto(criatura), desafio ? `${t('catalog.cr')} ${desafio}` : '', criatura.invocacion ? t('catalog.summon') : ''].filter(Boolean).join(' · '),
      buscable: `${texto(criatura.habitat)} ${texto(criatura.alineamiento)}`,
      filtros: { tipo: texto(criatura.tipo), tamano: texto(criatura.tamano), desafio },
    }]
  }))
}

const filtros: FiltroCatalogo[] = [
  { id: 'tipo', etiqueta: 'catalog.type' },
  { id: 'tamano', etiqueta: 'catalog.size' },
  { id: 'desafio', etiqueta: 'catalog.cr', orden: (a, b) => valorDesafio(a) - valorDesafio(b) },
]

function ficha(e: EntradaCatalogo, t: Traducir) {
  const c = e.elemento
  const carac = objeto(c.caracteristicas)
  const secciones = objeto(c.secciones)
  const velocidades = lista(c.velocidades).map(v => [texto(v.tipo) && texto(v.tipo).toLowerCase() !== 'caminar' ? texto(v.tipo) : '', texto(v.valor), texto(v.condicion) ? `(${texto(v.condicion)})` : ''].filter(Boolean).join(' ')).filter(Boolean)
  const salvaciones = CARACTERISTICAS.flatMap(([id, abrev]) => { const s = texto(objeto(carac[id]).salvacion); return s ? [`${t(abrev)} ${s}`] : [] })
  const habilidades = lista(c.habilidades).map(h => `${texto(h.nombre)} ${texto(h.bonificador)}`.trim()).filter(Boolean)
  const desafio = texto(c.desafio)
  const extrasDesafio = [texto(c.experiencia) ? `${texto(c.experiencia)} PX` : '', texto(c.competencia) ? `${t('catalog.pb')} ${texto(c.competencia)}` : ''].filter(Boolean).join('; ')
  const linea = (etiqueta: string, valor: string) => valor ? <p><strong>{etiqueta}</strong> {valor}</p> : null
  return <>
    <div className="catalogo__estadisticas">
      {linea(t('catalog.ac'), conNotas(c.ca))}
      {linea(t('catalog.initiative'), conNotas(c.iniciativa))}
      {linea(t('catalog.hp'), conNotas(c.pg))}
      {linea(t('catalog.speed'), velocidades.join(', '))}
      <dl className="catalogo__caracteristicas">{CARACTERISTICAS.map(([id, abrev]) => {
        const p = Number(objeto(carac[id]).puntuacion)
        return <div key={id}><dt>{t(abrev)}</dt><dd>{Number.isFinite(p) && p > 0 ? <>{p}<small>{modificador(p)}</small></> : '—'}</dd></div>
      })}</dl>
      {linea(t('catalog.savingThrows'), salvaciones.join(', '))}
      {linea(t('catalog.skills'), habilidades.join(', '))}
      {linea(t('catalog.vulnerabilities'), texto(c.vulnerabilidades))}
      {linea(t('catalog.resistances'), texto(c.resistencias))}
      {linea(t('catalog.damageImmunities'), texto(c.inmunidadesDano))}
      {linea(t('catalog.conditionImmunities'), texto(c.inmunidadesEstados))}
      {linea(t('catalog.senses'), texto(c.sentidos))}
      {linea(t('catalog.languages'), texto(c.idiomas))}
      {linea(t('catalog.cr'), desafio ? (extrasDesafio ? `${desafio} (${extrasDesafio})` : desafio) : '')}
      {linea(t('catalog.alignment'), texto(c.alineamiento))}
      {linea(t('catalog.habitat'), texto(c.habitat))}
      {linea(t('catalog.treasure'), texto(c.tesoro))}
    </div>
    {SECCIONES.map(([id, etiqueta]) => {
      const entradas = lista(secciones[id])
      return entradas.length ? <Bloque key={id} titulo={t(etiqueta)}>
        <div className="catalogo__entradas">{entradas.map((r, i) => <Entrada key={texto(r.id) || i} nombre={nombreDe(r, t('catalog.unnamed'))} descripcion={r.descripcion}/>)}</div>
      </Bloque> : null
    })}
    {texto(c.notas) && <Bloque titulo={t('catalog.notes')}><Texto valor={c.notas}/></Bloque>}
  </>
}

const subtitulo = (e: EntradaCatalogo) => [tipoCompleto(e.elemento), texto(e.elemento.alineamiento)].filter(Boolean).join(', ')

export default function CatalogoCriaturas() {
  return <CatalogoVista titulo="library.monsters" subtitulo="catalog.monstersSubtitle" icono={Skull}
    placeholder="catalog.searchMonsters" vacio="catalog.emptyMonsters" armar={armar} filtros={filtros} ficha={ficha} subtituloFicha={subtitulo}/>
}
