import { Dna } from 'lucide-react'
import CatalogoVista, { type EntradaCatalogo, type FiltroCatalogo, type Traducir } from '../../components/biblioteca/catalogo/CatalogoVista'
import { Bloque, Datos, Entrada, Texto } from '../../components/biblioteca/catalogo/piezas'
import { tamanosEspecie, velocidadesEspecie, visionEspecie } from '../../lib/datosEspecie'
import { lista, nombreDe, objeto, otorgaTexto, texto, textos } from '../../lib/catalogoDatos'
import type { Registro, VersionPublicada } from '../../services/catalogo'

const tamanos = (especie: Registro) => lista(especie.tamanos).map(t => texto(t.nombre)).filter(Boolean)

function armar(versiones: VersionPublicada[]): EntradaCatalogo[] {
  return versiones.flatMap(version => version.contenido.especies.flatMap((especie, i) => {
    const nombre = nombreDe(especie)
    if (!nombre) return []
    const tipos = textos(especie.tiposCriatura)
    return [{
      clave: `${version.versionId}:${texto(especie.id) || i}`,
      nombre, elemento: especie, version,
      detalle: [tipos.join(', '), tamanos(especie).join(' o ')].filter(Boolean).join(' · '),
      buscable: [...lista(especie.linajes), ...lista(especie.rasgos)].map(x => nombreDe(x)).join(' '),
      filtros: { tipo: tipos, tamano: tamanos(especie) },
    }]
  }))
}

const filtros: FiltroCatalogo[] = [
  { id: 'tipo', etiqueta: 'catalog.creatureType' },
  { id: 'tamano', etiqueta: 'catalog.size' },
]

const RECUPERACION: Record<string, string> = { descanso_corto: 'descanso corto', descanso_largo: 'descanso largo' }
/** «2 usos · se recuperan tras un descanso largo». */
function usosTransformacion(tr: Registro): string {
  const config = objeto(tr.configuracionUsos)
  const tipo = texto(config.tipo)
  const cantidad = texto(config.cantidad)
  const usos = tipo === 'ilimitado' ? 'Ilimitados'
    : tipo === 'competencia' ? 'Igual a tu bonificador por competencia'
    : tipo === 'nivel' ? 'Según tu nivel'
    : tipo === 'caracteristica' ? `Modificador de ${texto(config.caracteristica) || 'característica'}`
    : tipo === 'especial' ? texto(config.reglaEspecial)
    : cantidad ? `${cantidad} ${cantidad === '1' ? 'uso' : 'usos'}` : texto(tr.usos)
  const recuperacion = texto(config.recuperacion)
  const tras = RECUPERACION[recuperacion] ? `se recuperan tras un ${RECUPERACION[recuperacion]}` : recuperacion === 'otro' ? texto(config.recuperacionEspecial) : ''
  return [usos, tras].filter(Boolean).join(' · ')
}

function ficha(e: EntradaCatalogo, t: Traducir) {
  const especie = e.elemento
  const conjuros = e.version.contenido.conjuros
  const rasgos = lista(especie.rasgos)
  const linajes = lista(especie.linajes)
  const transformaciones = lista(especie.transformaciones)
  const adicionales = lista(especie.camposAdicionales)
  return <>
    <Datos filas={[
      [t('catalog.creatureType'), textos(especie.tiposCriatura).join(', ')],
      [t('catalog.size'), tamanosEspecie(especie)],
      [t('catalog.speed'), velocidadesEspecie(especie)],
      [t('catalog.darkvision'), visionEspecie(especie)],
      ...adicionales.map(c => [texto(c.nombre), typeof c.valor === 'boolean' ? (c.valor ? t('catalog.yes') : t('catalog.no')) : texto(c.valor)] as [string, string]),
      [t('catalog.source'), texto(especie.pagina) ? `${t('catalog.page')} ${texto(especie.pagina)}` : ''],
    ]}/>
    <Texto valor={especie.descripcion}/>
    {rasgos.length > 0 && <Bloque titulo={t('catalog.traits')}>
      <div className="catalogo__entradas">{rasgos.map((r, i) => <Entrada key={texto(r.id) || i} nombre={nombreDe(r, t('catalog.unnamed'))} descripcion={r.descripcion} nota={otorgaTexto(r, conjuros)}/>)}</div>
    </Bloque>}
    {linajes.length > 0 && <Bloque titulo={t('catalog.lineages')}>
      <div className="catalogo__entradas">{linajes.map((l, i) => <Entrada key={texto(l.id) || i} variante="destacada" nombre={nombreDe(l, t('catalog.unnamed'))} descripcion={l.descripcion}>
        {lista(l.beneficios).map((b, j) => <div key={texto(b.id) || j} className="catalogo__subentrada">
          <span className="catalogo__etiqueta">{t('catalog.level')} {texto(b.nivel) || '1'}</span>
          <Texto valor={b.descripcion}/>
          {otorgaTexto(b, conjuros, false) && <p className="catalogo__nota">{otorgaTexto(b, conjuros, false)}</p>}
        </div>)}
      </Entrada>)}</div>
    </Bloque>}
    {transformaciones.length > 0 && <Bloque titulo={t('catalog.transformations')}>
      <div className="catalogo__entradas">{transformaciones.map((tr, i) => <Entrada key={texto(tr.id) || i} variante="destacada" nombre={nombreDe(tr, t('catalog.unnamed'))}
        etiqueta={Number(tr.nivelRequerido) > 1 ? `${t('catalog.fromLevel')} ${texto(tr.nivelRequerido)}` : undefined} descripcion={tr.descripcion}>
        <Datos filas={[
          [t('catalog.activation'), texto(tr.activacion)],
          [t('catalog.duration'), texto(tr.duracion)],
          [t('catalog.uses'), usosTransformacion(tr)],
        ]}/>
        <Texto valor={tr.efectosGenerales}/>
        {lista(tr.opciones).length > 0 && <div className="catalogo__entradas catalogo__entradas--anidadas">
          {lista(tr.opciones).map((o, j) => <Entrada key={texto(o.id) || j} nombre={nombreDe(o, t('catalog.unnamed'))} descripcion={o.descripcion}/>)}
        </div>}
        {lista(tr.beneficios).map((b, j) => <div key={texto(b.id) || j} className="catalogo__subentrada">
          <span className="catalogo__etiqueta">{t('catalog.level')} {texto(b.nivel) || '1'}</span>
          <Texto valor={b.descripcion}/>
        </div>)}
      </Entrada>)}</div>
    </Bloque>}
  </>
}

export default function CatalogoEspecies() {
  return <CatalogoVista titulo="library.species" subtitulo="catalog.speciesSubtitle" icono={Dna}
    placeholder="catalog.searchSpecies" vacio="catalog.emptySpecies" armar={armar} filtros={filtros} ficha={ficha}/>
}
