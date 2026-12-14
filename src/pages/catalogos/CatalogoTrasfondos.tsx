import { ScrollText } from 'lucide-react'
import { Link } from 'react-router-dom'
import CatalogoVista, { type EntradaCatalogo, type FiltroCatalogo, type Traducir } from '../../components/biblioteca/catalogo/CatalogoVista'
import { Bloque, Datos, Texto } from '../../components/biblioteca/catalogo/piezas'
import { lista, nombreDe, objeto, texto, textos } from '../../lib/catalogoDatos'
import type { VersionPublicada } from '../../services/catalogo'

const DISTRIBUCION: Record<string, string> = { '2_1': '+2 y +1', '1_1_1': '+1 a las tres' }

function armar(versiones: VersionPublicada[]): EntradaCatalogo[] {
  return versiones.flatMap(version => version.contenido.trasfondos.flatMap((trasfondo, i) => {
    const nombre = nombreDe(trasfondo)
    if (!nombre) return []
    const dote = version.contenido.dotes.find(d => texto(d.id) === texto(trasfondo.doteOrigenId))
    const caracteristicas = textos(trasfondo.caracteristicas)
    return [{
      clave: `${version.versionId}:${texto(trasfondo.id) || i}`,
      nombre, elemento: trasfondo, version,
      detalle: [caracteristicas.join(', '), dote ? nombreDe(dote) : ''].filter(Boolean).join(' · '),
      buscable: textos(trasfondo.competenciasHabilidades).join(' '),
      filtros: { caracteristica: caracteristicas, habilidad: textos(trasfondo.competenciasHabilidades) },
    }]
  }))
}

const filtros: FiltroCatalogo[] = [
  { id: 'caracteristica', etiqueta: 'catalog.ability' },
  { id: 'habilidad', etiqueta: 'catalog.skill' },
]

function ficha(e: EntradaCatalogo, t: Traducir) {
  const tr = e.elemento
  const dote = e.version.contenido.dotes.find(d => texto(d.id) === texto(tr.doteOrigenId))
  const aumento = objeto(tr.aumentoCaracteristicas)
  const distribuciones = textos(aumento.distribuciones).map(d => DISTRIBUCION[d] ?? d)
  const idiomas = lista(tr.idiomas).map(x => texto(x.tipo) === 'eleccion' ? (texto(x.idioma) || t('catalog.languageOfChoice')) : texto(x.idioma)).filter(Boolean)
  const objetos = e.version.contenido.objetos
  const nombreObjeto = (id: unknown) => nombreDe(objetos.find(o => texto(o.id) === texto(id)) ?? {}) || t('catalog.unknownItem')
  const opciones = lista(tr.opcionesEquipo)
  const enlaceDote = dote
    ? <Link to={`/biblioteca/dotes?id=${encodeURIComponent(`${e.version.versionId}:${texto(dote.id)}`)}`}>{nombreDe(dote)}</Link>
    : ''
  return <>
    <Texto valor={tr.descripcion}/>
    <Datos filas={[
      [t('catalog.abilityScores'), textos(tr.caracteristicas).join(', ')],
      [t('catalog.abilityIncrease'), aumento.habilitado === false ? '' : distribuciones.join(' o ')],
      [t('catalog.originFeat'), enlaceDote],
      [t('catalog.fixedSpellList'), texto(tr.listaConjurosFijada)],
      [t('catalog.skillProficiencies'), textos(tr.competenciasHabilidades).join(', ')],
      [t('catalog.toolProficiencies'), textos(tr.competenciasHerramientas).join(', ')],
      [t('catalog.languages'), idiomas.join(', ')],
    ]}/>
    {opciones.length > 0 && <Bloque titulo={t('catalog.startingEquipment')}>
      <p className="catalogo__ayuda">{t('catalog.chooseOneOption')}</p>
      <div className="catalogo__equipo">{opciones.map((op, i) => <div key={texto(op.id) || i} className="catalogo__equipo-opcion">
        <span>{texto(op.nombre) || `${t('catalog.option')} ${String.fromCharCode(65 + i)}`}</span>
        <ul>
          {lista(op.objetos).map((o, j) => <li key={j}><span>{nombreObjeto(o.objetoId)}</span><span>× {Number(o.cantidad) > 0 ? texto(o.cantidad) : '1'}</span></li>)}
          {lista(op.monedas).filter(m => Number(m.cantidad) > 0).map((m, j) => <li key={`m${j}`}><span>{t('catalog.coins')}</span><span>{texto(m.cantidad)} {texto(m.moneda).toLowerCase() || 'po'}</span></li>)}
        </ul>
      </div>)}</div>
    </Bloque>}
  </>
}

export default function CatalogoTrasfondos() {
  return <CatalogoVista titulo="library.backgrounds" subtitulo="catalog.backgroundsSubtitle" icono={ScrollText}
    placeholder="catalog.searchBackgrounds" vacio="catalog.emptyBackgrounds" armar={armar} filtros={filtros} ficha={ficha}/>
}
