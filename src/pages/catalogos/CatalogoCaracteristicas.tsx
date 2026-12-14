import { Sparkles } from 'lucide-react'
import CatalogoVista, { type EntradaCatalogo, type FiltroCatalogo, type Traducir } from '../../components/biblioteca/catalogo/CatalogoVista'
import { Bloque, Chips, Datos, Texto } from '../../components/biblioteca/catalogo/piezas'
import { nombreDe, objeto, texto, textos } from '../../lib/catalogoDatos'
import type { TranslationKey } from '../../i18n/translations'
import type { VersionPublicada } from '../../services/catalogo'

const TIPOS: Record<string, TranslationKey> = {
  maestria_arma: 'catalog.ruleMastery', propiedad_arma: 'catalog.ruleProperty', moneda: 'catalog.ruleCoin',
  regla_arma: 'catalog.ruleWeapon', otra: 'catalog.ruleOther',
}
const ORDEN = Object.keys(TIPOS)
const textoTipo = (v: string, t: Traducir) => TIPOS[v] ? t(TIPOS[v]) : v

function armar(versiones: VersionPublicada[], t: Traducir): EntradaCatalogo[] {
  return versiones.flatMap(version => version.contenido.caracteristicas.flatMap((regla, i) => {
    const nombre = nombreDe(regla)
    if (!nombre) return []
    const tipo = texto(regla.tipo) || 'otra'
    return [{
      clave: `${version.versionId}:${texto(regla.id) || i}`,
      nombre, elemento: regla, version,
      detalle: [textoTipo(tipo, t), texto(regla.codigo) !== nombre ? texto(regla.codigo) : ''].filter(Boolean).join(' · '),
      filtros: { tipo },
    }]
  }))
}

const filtros: FiltroCatalogo[] = [
  { id: 'tipo', etiqueta: 'catalog.type', orden: (a, b) => ORDEN.indexOf(a) - ORDEN.indexOf(b), textoOpcion: textoTipo },
]

function ficha(e: EntradaCatalogo, t: Traducir) {
  const regla = e.elemento
  const datos = objeto(regla.datos)
  const tipo = texto(regla.tipo)
  // Armas del libro que usan esta maestría o propiedad.
  const armas = e.version.contenido.objetos.filter(o => {
    const d = objeto(o.datos)
    return texto(d.maestriaCaracteristicaId) === texto(regla.id) || textos(d.propiedadCaracteristicaIds).includes(texto(regla.id))
  }).map(o => nombreDe(o)).filter(Boolean).sort((a, b) => a.localeCompare(b, 'es'))
  return <>
    <Datos filas={[
      [t('catalog.type'), textoTipo(tipo || 'otra', t)],
      [t('catalog.code'), texto(regla.codigo) !== nombreDe(regla) ? texto(regla.codigo) : ''],
      [t('catalog.goldValue'), tipo === 'moneda' && texto(datos.valorOro) ? `${texto(datos.valorOro)} po` : ''],
      [t('catalog.weight'), tipo === 'moneda' && texto(datos.pesoGramos) ? `${texto(datos.pesoGramos)} g` : ''],
    ]}/>
    <Texto valor={regla.descripcion}/>
    {armas.length > 0 && <Bloque titulo={t('catalog.weaponsWithIt')}><Chips valores={armas}/></Bloque>}
  </>
}

export default function CatalogoCaracteristicas() {
  return <CatalogoVista titulo="library.other" subtitulo="catalog.featuresSubtitle" icono={Sparkles}
    placeholder="catalog.searchFeatures" vacio="catalog.emptyFeatures" armar={armar} filtros={filtros} ficha={ficha}/>
}
