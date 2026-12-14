import { useState } from 'react'
import { Shield } from 'lucide-react'
import CatalogoVista, { type EntradaCatalogo, type Traducir } from '../../components/biblioteca/catalogo/CatalogoVista'
import { Bloque, Datos, Entrada, Texto } from '../../components/biblioteca/catalogo/piezas'
import { calcularFormula } from '../../lib/formulasProgresion'
import { lista, nombreDe, objeto, texto, textos } from '../../lib/catalogoDatos'
import { useLanguage } from '../../i18n/useLanguage'
import type { Registro, VersionPublicada } from '../../services/catalogo'

const normalizar = (v: string) => v.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim()
const subclasesDe = (clase: Registro, version: VersionPublicada) =>
  version.contenido.subclases.filter(s => texto(objeto(s.datos).claseId) === texto(clase.id))

function armar(versiones: VersionPublicada[], t: Traducir): EntradaCatalogo[] {
  return versiones.flatMap(version => version.contenido.clases.flatMap((clase, i) => {
    const nombre = nombreDe(clase)
    if (!nombre) return []
    const subclases = subclasesDe(clase, version)
    const dado = texto(objeto(clase.datos).dadoGolpe)
    return [{
      clave: `${version.versionId}:${texto(clase.id) || i}`,
      nombre, elemento: clase, version,
      detalle: [dado ? `${t('catalog.hitDie')} d${dado}` : '', `${subclases.length} ${t(subclases.length === 1 ? 'catalog.subclass' : 'catalog.subclasses').toLowerCase()}`].filter(Boolean).join(' · '),
      buscable: subclases.map(s => nombreDe(s)).join(' '),
    }]
  }))
}

const idRasgo = (clave: string, rasgo: Registro, origen: string, i: number) => `rasgo-${clave}-${origen}-${texto(rasgo.id) || i}`.replace(/[^\w-]/g, '_')
const irA = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })

function FichaClase({ entrada }: { entrada: EntradaCatalogo }) {
  const { t } = useLanguage()
  const [subclaseId, setSubclaseId] = useState('')
  const clase = entrada.elemento
  const datos = objeto(clase.datos)
  const competencias = objeto(datos.competencias)
  const subclases = subclasesDe(clase, entrada.version)
  const subclase = subclases.find((s, i) => (texto(s.id) || String(i)) === subclaseId)
  const catalogoObjetos = [...lista(datos.objetosCatalogo), ...entrada.version.contenido.objetos]
  const nombreObjeto = (id: unknown, respaldo?: unknown) => nombreDe(catalogoObjetos.find(o => texto(o.id) === texto(id)) ?? {}) || texto(respaldo) || t('catalog.unknownItem')

  const rasgosBase = lista(datos.rasgos).map((r, i) => ({ r, origen: 'base', id: idRasgo(entrada.clave, r, 'base', i) }))
  const rasgosSub = subclase ? lista(objeto(subclase.datos).rasgos).map((r, i) => ({ r, origen: 'sub', id: idRasgo(entrada.clave, r, 'sub', i) })) : []
  const rasgos = [...rasgosBase, ...rasgosSub].sort((a, b) => Number(a.r.nivel || 0) - Number(b.r.nivel || 0))
  const filas = lista(datos.progresion)
  const columnas = lista(datos.columnasProgresion).filter(c => c.tipo !== 'caracteristicas')
  const celdas = objeto(datos.celdasProgresion)
  const grupos = lista(datos.equipoOpciones)
  const armas = [...textos(competencias.armasCategorias), ...textos(competencias.armasEspecificas).map(id => nombreObjeto(id))]

  const nombreClase = normalizar(entrada.nombre)
  const conjuros = entrada.version.contenido.conjuros.filter(c => textos(c.clases).some(x => normalizar(x) === nombreClase))
  const niveles = [...new Set(conjuros.map(c => Number(c.nivel ?? 0) || 0))].sort((a, b) => a - b)

  return <>
    <Texto valor={clase.descripcion || clase.resumen}/>
    {subclases.length > 0 && <Bloque titulo={t('catalog.subclasses')}>
      <div className="catalogo__opciones" role="group" aria-label={t('catalog.chooseSubclass')}>
        <button type="button" className={`catalogo__opcion${!subclaseId ? ' catalogo__opcion--activa' : ''}`} aria-pressed={!subclaseId} onClick={() => setSubclaseId('')}>{t('catalog.noSubclass')}</button>
        {subclases.map((s, i) => {
          const id = texto(s.id) || String(i)
          return <button type="button" key={id} className={`catalogo__opcion${subclaseId === id ? ' catalogo__opcion--activa' : ''}`} aria-pressed={subclaseId === id} onClick={() => setSubclaseId(id)}>{nombreDe(s, t('catalog.unnamed'))}</button>
        })}
      </div>
      {subclase && <Texto valor={subclase.descripcion}/>}
    </Bloque>}
    <Bloque titulo={t('catalog.general')}>
      <Datos filas={[
        [t('catalog.hitDie'), texto(datos.dadoGolpe) ? `d${texto(datos.dadoGolpe)}` : ''],
        [t('catalog.primaryAbility'), textos(datos.caracteristicasPrincipales).join(', ') || texto(datos.caracteristicaPrincipal)],
        [t('catalog.savingThrows'), textos(datos.salvaciones).join(', ')],
        [t('catalog.armor'), textos(competencias.armaduras).join(', ') || textos(datos.armaduras).join(', ')],
        [t('catalog.weapons'), armas.join(', ') || textos(datos.armas).join(', ')],
        [t('catalog.tools'), textos(datos.herramientas).join(', ') || texto(datos.herramientas)],
        [t('catalog.skills'), textos(competencias.habilidadesOpciones).join(', ') || textos(datos.habilidades).join(', ')],
        [t('catalog.skillsToChoose'), texto(competencias.habilidadesCantidad)],
      ]}/>
    </Bloque>
    {(grupos.length > 0 || texto(datos.equipoInicial)) && <Bloque titulo={t('catalog.startingEquipment')}>
      <Texto valor={datos.equipoInicial}/>
      {grupos.map((grupo, i) => <div key={i}>
        <h4>{grupos.length > 1 ? `${t('catalog.group')} ${i + 1} · ` : ''}{t('catalog.choose')} {texto(grupo.elegir) || '1'}</h4>
        <div className="catalogo__equipo">{lista(grupo.opciones).map((opcion, j) => <div key={j} className="catalogo__equipo-opcion">
          <span>{t('catalog.option')} {String.fromCharCode(65 + j)}</span>
          <ul>
            {lista(opcion.objetos).map((item, k) => <li key={k}><span>{nombreObjeto(item.objetoId, item.nombre)}</span><span>× {Number(item.cantidad) > 0 ? texto(item.cantidad) : '1'}</span></li>)}
            {Number(opcion.oro) > 0 && <li><span>{t('catalog.gold')}</span><span>{texto(opcion.oro)} po</span></li>}
          </ul>
        </div>)}</div>
      </div>)}
    </Bloque>}
    {filas.length > 0 && <Bloque titulo={t('catalog.progression')}>
      <div className="catalogo__tabla-scroll"><table className="catalogo__tabla">
        <thead><tr><th scope="col">{t('catalog.level')}</th><th scope="col">{t('catalog.features')}</th>{columnas.map((col, i) => <th scope="col" key={i}>{nombreDe(col)}</th>)}</tr></thead>
        <tbody>{filas.map((fila, i) => {
          const nivel = Number(fila.nivel)
          const celda = objeto(celdas[texto(fila.nivel)])
          const delNivel = rasgos.filter(x => Number(x.r.nivel) === nivel)
          return <tr key={i}>
            <th scope="row">{texto(fila.nivel)}</th>
            <td>{delNivel.length ? delNivel.map(x => <button type="button" key={x.id} onClick={() => irA(x.id)}
              className={`catalogo__enlace${x.origen === 'sub' ? ' catalogo__enlace--subclase' : ''}`}>{nombreDe(x.r)}</button>) : '—'}</td>
            {columnas.map((col, j) => <td key={j}>{col.tipo === 'formula' ? calcularFormula(texto(col.formula), nivel)
              : texto(celda[texto(col.id)]) || (texto(col.id) === 'competencia' ? `+${texto(fila.bonificadorCompetencia)}` : texto(col.id) === 'notas' ? texto(fila.notas) : '—')}</td>)}
          </tr>
        })}</tbody>
      </table></div>
    </Bloque>}
    {rasgos.length > 0 && <Bloque titulo={t('catalog.featuresByLevel')}>
      <div className="catalogo__entradas">{rasgos.map(x => <Entrada key={x.id} id={x.id} variante={x.origen === 'sub' ? 'subclase' : undefined}
        nombre={nombreDe(x.r, t('catalog.unnamed'))} etiqueta={`${t('catalog.level')} ${texto(x.r.nivel) || '1'}${x.origen === 'sub' && subclase ? ` · ${nombreDe(subclase)}` : ''}`} descripcion={x.r.descripcion}/>)}</div>
    </Bloque>}
    {conjuros.length > 0 && <Bloque titulo={t('catalog.spellList')}>
      <Datos filas={niveles.map(n => [n === 0 ? t('catalog.cantrips') : `${t('catalog.level')} ${n}`,
        conjuros.filter(c => (Number(c.nivel ?? 0) || 0) === n).map(c => nombreDe(c)).sort((a, b) => a.localeCompare(b, 'es')).join(', ')])}/>
    </Bloque>}
  </>
}

const ficha = (entrada: EntradaCatalogo) => <FichaClase entrada={entrada}/>

export default function CatalogoClases() {
  return <CatalogoVista titulo="library.classes" subtitulo="catalog.classesSubtitle" icono={Shield}
    placeholder="catalog.searchClasses" vacio="catalog.emptyClasses" armar={armar} ficha={ficha}/>
}
