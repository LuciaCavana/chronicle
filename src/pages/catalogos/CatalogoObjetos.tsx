import { Swords } from 'lucide-react'
import CatalogoVista, { type EntradaCatalogo, type FiltroCatalogo, type Traducir } from '../../components/biblioteca/catalogo/CatalogoVista'
import { Bloque, Chips, Datos, Texto } from '../../components/biblioteca/catalogo/piezas'
import { lista, nombreDe, objeto, texto, textos } from '../../lib/catalogoDatos'
import type { Registro, VersionPublicada } from '../../services/catalogo'

/** Los mismos tipos que el formulario de objetos. */
const TIPOS: Record<string, string> = {
  arma: 'Arma', armadura: 'Armadura o escudo', herramienta: 'Herramienta', juego: 'Juego', equipo: 'Equipo de aventura',
  paquete: 'Paquete de equipo', pocion: 'Poción', pergamino: 'Pergamino', municion: 'Munición', veneno: 'Veneno',
  montura: 'Montura', vehiculo: 'Vehículo', tesoro: 'Tesoro', anillo: 'Anillo', varita: 'Varita', baston: 'Bastón',
  cetro: 'Cetro', personalizado: 'Objeto personalizado',
}
const RAREZAS = ['Sin rareza', 'Común', 'Poco común', 'Raro', 'Muy raro', 'Legendario', 'Artefacto', 'Variable']
const MAESTRIAS: Record<string, string> = { Cleave: 'Hender', Graze: 'Rozar', Nick: 'Mellar', Push: 'Empujar', Sap: 'Debilitar', Slow: 'Ralentizar', Topple: 'Derribar', Vex: 'Molestar' }

const datosDe = (o: Registro) => objeto(o.datos)
const tipoDe = (o: Registro) => texto(datosDe(o).tipo) || 'equipo'
const rarezaDe = (o: Registro) => { const r = texto(datosDe(o).rareza); return r && r !== 'Sin rareza' ? r : '' }
const numero = (v: unknown) => v === null || v === undefined || v === '' ? '' : texto(v)

function armar(versiones: VersionPublicada[], t: Traducir): EntradaCatalogo[] {
  return versiones.flatMap(version => version.contenido.objetos.flatMap((o, i) => {
    const nombre = nombreDe(o)
    if (!nombre) return []
    const d = datosDe(o)
    const tipo = tipoDe(o)
    return [{
      clave: `${version.versionId}:${texto(o.id) || i}`,
      nombre, elemento: o, version,
      detalle: [texto(d.subtipo) || TIPOS[tipo] || tipo, rarezaDe(o), d.magico === true ? t('catalog.magic') : ''].filter(Boolean).join(' · '),
      buscable: `${texto(d.subtipo)} ${texto(d.tipoDanio)}`,
      filtros: { tipo, rareza: texto(d.rareza) || 'Sin rareza', magico: d.magico === true ? 'si' : 'no' },
    }]
  }))
}

const filtros: FiltroCatalogo[] = [
  { id: 'tipo', etiqueta: 'catalog.type', orden: (a, b) => (TIPOS[a] ?? a).localeCompare(TIPOS[b] ?? b, 'es'), textoOpcion: v => TIPOS[v] ?? v },
  { id: 'rareza', etiqueta: 'catalog.rarity', orden: (a, b) => RAREZAS.indexOf(a) - RAREZAS.indexOf(b) },
  { id: 'magico', etiqueta: 'catalog.magic', orden: (a, b) => b.localeCompare(a), textoOpcion: (v, t) => v === 'si' ? t('catalog.yes') : t('catalog.no') },
]

function ficha(e: EntradaCatalogo, t: Traducir) {
  const o = e.elemento
  const d = datosDe(o)
  const tipo = tipoDe(o)
  const objetos = e.version.contenido.objetos
  const reglas = e.version.contenido.caracteristicas
  const nombreObjeto = (id: unknown) => nombreDe(objetos.find(x => texto(x.id) === texto(id)) ?? {})
  const nombreRegla = (id: unknown) => nombreDe(reglas.find(x => texto(x.id) === texto(id)) ?? {})
  const precio = numero(d.precio) ? `${numero(d.precio)} ${(texto(d.moneda) || 'PO').toLowerCase()}` : ''
  const propiedades = textos(d.propiedadCaracteristicaIds).map(nombreRegla).filter(Boolean)
  const propiedadesTexto = propiedades.length ? propiedades : textos(d.propiedades)
  const maestria = nombreRegla(d.maestriaCaracteristicaId) || MAESTRIAS[texto(d.maestria)] || texto(d.maestria)
  const alcance = numero(d.alcanceNormal) ? `${numero(d.alcanceNormal)}${numero(d.alcanceLargo) ? `/${numero(d.alcanceLargo)}` : ''} pies` : ''
  const danio = texto(d.dadosDanio) ? `${texto(d.dadosDanio)}${texto(d.tipoDanio) ? ` ${texto(d.tipoDanio).toLowerCase()}` : ''}` : ''
  const contenido = lista(d.contenido).filter(c => texto(c.objetoId))
  const magicas: [string, string][] = [
    [t('catalog.charges'), numero(d.cargasMaximas) && Number(d.cargasMaximas) > 0 ? numero(d.cargasMaximas) : ''],
    [t('catalog.recharge'), texto(d.recuperacion)],
    [t('catalog.spells'), texto(d.conjurosAsociados)],
    [t('catalog.effects'), texto(d.efectosMagicos)],
    [t('catalog.resistances'), texto(d.resistencias)],
    [t('catalog.curse'), texto(d.maldiciones)],
  ]
  return <>
    <Datos filas={[
      [t('catalog.type'), [TIPOS[tipo] ?? tipo, texto(d.subtipo)].filter(Boolean).join(' · ')],
      [t('catalog.rarity'), rarezaDe(o)],
      [t('catalog.price'), precio],
      [t('catalog.weight'), numero(d.peso) ? `${numero(d.peso)} lb` : ''],
      [t('catalog.magic'), d.magico === true ? (d.vinculacion === true ? `${t('catalog.yes')} · ${t('catalog.requiresAttunement').toLowerCase()}${texto(d.requisitosVinculacion) ? ` (${texto(d.requisitosVinculacion)})` : ''}` : t('catalog.yes')) : ''],
      [t('catalog.consumable'), d.consumible === true ? t('catalog.yes') : ''],
      [t('catalog.baseItem'), nombreObjeto(d.objetoBaseId)],
      [t('catalog.source'), texto(d.pagina) ? `${t('catalog.page')} ${texto(d.pagina)}` : ''],
    ]}/>
    <Texto valor={o.descripcion}/>
    {tipo === 'arma' && <Bloque titulo={t('catalog.weaponStats')}>
      <Datos filas={[
        [t('catalog.proficiency'), [texto(d.competencia), texto(d.modalidad).toLowerCase()].filter(Boolean).join(' · ')],
        [t('catalog.damage'), danio],
        [t('catalog.versatile'), texto(d.danioVersatil)],
        [t('catalog.range'), alcance],
        [t('catalog.mastery'), maestria],
        [t('catalog.attackBonus'), Number(d.bonoAtaque) ? `+${numero(d.bonoAtaque)}`.replace('+-', '-') : ''],
        [t('catalog.damageBonus'), Number(d.bonoDanio) ? `+${numero(d.bonoDanio)}`.replace('+-', '-') : ''],
      ]}/>
      {propiedadesTexto.length > 0 && <><h4>{t('catalog.properties')}</h4><Chips valores={propiedadesTexto}/></>}
    </Bloque>}
    {tipo === 'armadura' && <Bloque titulo={t('catalog.armorStats')}>
      <Datos filas={[
        [t('catalog.armorCategory'), texto(d.claseArmadura)],
        [t('catalog.ac'), numero(d.ca) ? `${texto(d.claseArmadura) === 'Escudo' ? '+' : ''}${numero(d.ca)}${['Ligera', 'Media'].includes(texto(d.claseArmadura)) ? ` + ${t('catalog.dexMod')}${numero(d.destrezaMaxima) && texto(d.claseArmadura) === 'Media' ? ` (máx. ${numero(d.destrezaMaxima)})` : ''}` : ''}` : ''],
        [t('catalog.minStrength'), Number(d.fuerzaMinima) ? numero(d.fuerzaMinima) : ''],
        [t('catalog.stealth'), d.sigiloDesventaja === true ? t('catalog.disadvantage') : ''],
        [t('catalog.don'), texto(d.tiempoEquipar)],
        [t('catalog.doff'), texto(d.tiempoQuitar)],
      ]}/>
    </Bloque>}
    {(tipo === 'herramienta' || tipo === 'juego') && <Bloque titulo={t('catalog.toolUse')}>
      <Datos filas={[[t('catalog.proficiency'), texto(d.competenciaAsociada)], [t('catalog.check'), texto(d.prueba)]]}/>
      {textos(d.variantes).length > 0 && <><h4>{t('catalog.variants')}</h4><Chips valores={textos(d.variantes)}/></>}
    </Bloque>}
    {(tipo === 'paquete' || tipo === 'equipo') && (contenido.length > 0 || numero(d.capacidad) || numero(d.usos)) && <Bloque titulo={t('catalog.contents')}>
      <Datos filas={[[t('catalog.capacity'), numero(d.capacidad) ? `${numero(d.capacidad)} lb` : ''], [t('catalog.uses'), numero(d.usos)]]}/>
      {contenido.length > 0 && <div className="catalogo__equipo"><div className="catalogo__equipo-opcion"><ul>
        {contenido.map((c, i) => <li key={i}><span>{nombreObjeto(c.objetoId) || t('catalog.unknownItem')}</span><span>× {Number(c.cantidad) > 0 ? texto(c.cantidad) : '1'}</span></li>)}
      </ul></div></div>}
    </Bloque>}
    {['pocion', 'pergamino', 'municion', 'veneno', 'montura', 'vehiculo', 'tesoro', 'anillo', 'varita', 'baston', 'cetro', 'personalizado'].includes(tipo) && <Datos filas={[
      [t('catalog.effect'), texto(d.efecto) || texto(d.efectos)],
      [t('catalog.duration'), texto(d.duracion)],
      [t('catalog.uses'), numero(d.usos)],
      [t('catalog.spell'), [texto(d.conjuro), numero(d.nivelConjuro) ? `${t('catalog.level')} ${numero(d.nivelConjuro)}` : ''].filter(Boolean).join(' · ')],
      [t('catalog.requirements'), texto(d.requisitos)],
      [t('catalog.compatibleWeapons'), texto(d.compatibilidad)],
      [t('catalog.properties'), texto(d.propiedadesTexto)],
      [t('catalog.application'), texto(d.aplicacion)],
      [t('catalog.saveDc'), numero(d.cd)],
      [t('catalog.damage'), tipo === 'veneno' ? texto(d.dadosDanio) : ''],
      [t('catalog.speed'), texto(d.velocidad)],
      [t('catalog.capacity'), numero(d.capacidad)],
      [t('catalog.crew'), numero(d.tripulacion)],
      [t('catalog.medium'), texto(d.medio)],
      [t('catalog.material'), texto(d.material)],
      [t('catalog.focus'), texto(d.foco)],
      [t('catalog.stats'), texto(d.estadisticas)],
    ]}/>}
    {d.magico === true && magicas.some(([, v]) => v) && <Bloque titulo={t('catalog.magicProperties')}>
      <Datos filas={magicas}/>
    </Bloque>}
    {texto(d.reglas) && <Bloque titulo={t('catalog.rulesNotes')}><Texto valor={d.reglas}/></Bloque>}
  </>
}

export default function CatalogoObjetos() {
  return <CatalogoVista titulo="library.items" subtitulo="catalog.itemsSubtitle" icono={Swords}
    placeholder="catalog.searchItems" vacio="catalog.emptyItems" armar={armar} filtros={filtros} ficha={ficha}/>
}
