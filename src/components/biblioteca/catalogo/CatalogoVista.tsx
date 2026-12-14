import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ArrowLeft, ArrowUp, BookOpen, Search, X, type LucideIcon } from 'lucide-react'
import AppLayout from '../../layout/AppLayout'
import { cargarContenidoPublicado, type Registro, type VersionPublicada } from '../../../services/catalogo'
import { useLanguage } from '../../../i18n/useLanguage'
import type { TranslationKey } from '../../../i18n/translations'
import '../../../styles/biblioteca/Catalogo.css'

/** Un elemento del catálogo: lo que se muestra en la lista y lo necesario para su ficha. */
export type EntradaCatalogo = {
  /** Única y estable: se usa en el enlace (?id=). */
  clave: string
  nombre: string
  /** Segundo renglón de la lista («Nivel 3 · Evocación»). */
  detalle: string
  elemento: Registro
  version: VersionPublicada
  /** Texto extra para el buscador, además del nombre, el detalle y el libro. */
  buscable?: string
  /** Valor de cada filtro para esta entrada (uno o varios). */
  filtros?: Record<string, string | string[]>
}

export type Traducir = (clave: TranslationKey) => string

export type FiltroCatalogo = {
  id: string
  etiqueta: TranslationKey
  /** Orden de las opciones; por defecto, alfabético. */
  orden?: (a: string, b: string) => number
  /** Texto de una opción, si no es el valor tal cual. */
  textoOpcion?: (valor: string, t: Traducir) => string
}

type Props = {
  titulo: TranslationKey
  subtitulo: TranslationKey
  icono: LucideIcon
  placeholder: TranslationKey
  vacio: TranslationKey
  armar: (versiones: VersionPublicada[], t: Traducir) => EntradaCatalogo[]
  filtros?: FiltroCatalogo[]
  ficha: (entrada: EntradaCatalogo, t: Traducir) => ReactNode
  /** Renglón bajo el nombre en la ficha; por defecto, el detalle de la lista. */
  subtituloFicha?: (entrada: EntradaCatalogo, t: Traducir) => string
}

const normalizar = (t: string) => t.toLocaleLowerCase('es').normalize('NFD').replace(/[̀-ͯ]/g, '')
const valoresDe = (v: string | string[] | undefined) => (Array.isArray(v) ? v : v ? [v] : []).filter(Boolean)

/**
 * Estructura común de los catálogos de la Biblioteca: lista con buscador y filtros a la
 * izquierda y la ficha del elemento elegido a la derecha. En el celular se ve una cosa por vez.
 */
export default function CatalogoVista({ titulo, subtitulo, icono: Icono, placeholder, vacio, armar, filtros = [], ficha, subtituloFicha }: Props) {
  const { t } = useLanguage()
  const [parametros, setParametros] = useSearchParams()
  const [versiones, setVersiones] = useState<VersionPublicada[] | null>(null)
  const [error, setError] = useState(false)
  const [busqueda, setBusqueda] = useState('')
  const [elegidos, setElegidos] = useState<Record<string, string>>({})
  // En el celular: si se abrió con un enlace a una ficha, se muestra la ficha.
  const [fichaAbierta, setFichaAbierta] = useState(() => parametros.has('id'))
  const [volverArriba, setVolverArriba] = useState(false)

  useEffect(() => {
    let activo = true
    cargarContenidoPublicado()
      .then(v => { if (activo) setVersiones(v) })
      .catch(() => { if (activo) setError(true) })
    return () => { activo = false }
  }, [])

  useEffect(() => {
    const contenedor = document.querySelector<HTMLElement>('.app-layout-content')
    if (!contenedor) return
    const comprobar = () => setVolverArriba(contenedor.scrollTop > 350)
    comprobar()
    contenedor.addEventListener('scroll', comprobar, { passive: true })
    return () => contenedor.removeEventListener('scroll', comprobar)
  }, [])

  const entradas = useMemo(() => versiones
    ? armar(versiones, t).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))
    : [], [versiones, armar, t])

  const opciones = useMemo(() => Object.fromEntries(filtros.map(f => {
    const unicos = [...new Set(entradas.flatMap(e => valoresDe(e.filtros?.[f.id])))]
    return [f.id, unicos.sort(f.orden ?? ((a, b) => a.localeCompare(b, 'es')))]
  })), [entradas, filtros])

  const termino = normalizar(busqueda.trim())
  const filtradas = entradas.filter(e => {
    if (termino && !normalizar(`${e.nombre} ${e.detalle} ${e.version.titulo} ${e.version.codigo} ${e.buscable ?? ''}`).includes(termino)) return false
    return filtros.every(f => !elegidos[f.id] || valoresDe(e.filtros?.[f.id]).includes(elegidos[f.id]))
  })
  const idElegido = parametros.get('id')
  const actual = filtradas.find(e => e.clave === idElegido) ?? filtradas[0]
  const hayFiltros = Boolean(busqueda) || Object.values(elegidos).some(Boolean)

  const elegir = (clave: string) => {
    setParametros({ id: clave }, { replace: true })
    setFichaAbierta(true)
    if (window.matchMedia('(max-width: 760px)').matches) document.querySelector<HTMLElement>('.app-layout-content')?.scrollTo({ top: 0 })
  }
  const limpiar = () => { setBusqueda(''); setElegidos({}) }

  return <AppLayout title={t(titulo)} subtitle={t(subtitulo)}>
    <div className={`catalogo${fichaAbierta ? ' catalogo--ficha-abierta' : ''}`}>
      <div className="catalogo__paneles">
        <aside className="catalogo__lista" aria-label={t(titulo)}>
          <div className="catalogo__lista-cabecera">
            <h2><Icono size={20} strokeWidth={1.8} aria-hidden="true"/>{t(titulo)}</h2>
            {versiones && <span className="catalogo__contador">{filtradas.length}</span>}
          </div>
          <label className="catalogo__buscar">
            <Search size={17} aria-hidden="true"/>
            <input type="search" aria-label={t(placeholder)} placeholder={t(placeholder)} value={busqueda} onChange={e => setBusqueda(e.target.value)}/>
          </label>
          {filtros.some(f => opciones[f.id]?.length > 1) && <div className="catalogo__filtros">
            {filtros.filter(f => opciones[f.id]?.length > 1).map(f => <label key={f.id} className="catalogo__filtro">
              <span>{t(f.etiqueta)}</span>
              <select value={elegidos[f.id] ?? ''} onChange={e => setElegidos(prev => ({ ...prev, [f.id]: e.target.value }))}>
                <option value="">{t('catalog.all')}</option>
                {opciones[f.id].map(v => <option key={v} value={v}>{f.textoOpcion ? f.textoOpcion(v, t) : v}</option>)}
              </select>
            </label>)}
          </div>}
          {hayFiltros && <button type="button" className="catalogo__limpiar" onClick={limpiar}><X size={14} aria-hidden="true"/>{t('catalog.clearFilters')}</button>}
          {error ? <p className="catalogo__estado" role="alert">{t('catalog.loadError')}</p>
            : !versiones ? <p className="catalogo__estado">{t('catalog.loading')}</p>
            : entradas.length === 0 ? <p className="catalogo__estado">{t(vacio)}</p>
            : filtradas.length === 0 ? <p className="catalogo__estado">{t('catalog.noResults')}</p>
            : <ul className="catalogo__resultados">{filtradas.map(e => <li key={e.clave}>
              <button type="button" className={`catalogo__item${actual?.clave === e.clave ? ' catalogo__item--activo' : ''}`}
                aria-current={actual?.clave === e.clave ? 'true' : undefined} onClick={() => elegir(e.clave)}>
                <strong>{e.nombre}</strong>
                {e.detalle && <span>{e.detalle}</span>}
                <small>{e.version.codigo || e.version.titulo}{e.version.idioma && e.version.idioma !== 'es' ? ` · ${e.version.idioma.toUpperCase()}` : ''}</small>
              </button>
            </li>)}</ul>}
        </aside>

        <section className="catalogo__detalle" aria-live="polite">
          <button type="button" className="catalogo__volver-lista" onClick={() => setFichaAbierta(false)}><ArrowLeft size={17} aria-hidden="true"/>{t('catalog.backToList')}</button>
          {!actual ? <p className="catalogo__estado catalogo__estado--ficha">{versiones && entradas.length ? t('catalog.pick') : ''}</p> : <article className="catalogo__ficha" key={actual.clave}>
            <header className="catalogo__ficha-cabecera">
              <h2>{actual.nombre}</h2>
              {(subtituloFicha ? subtituloFicha(actual, t) : actual.detalle) && <p>{subtituloFicha ? subtituloFicha(actual, t) : actual.detalle}</p>}
            </header>
            {ficha(actual, t)}
            <footer className="catalogo__origen">
              <span>{t('catalog.book')}: {actual.version.titulo || actual.version.codigo}{actual.version.idioma ? ` · ${actual.version.idioma.toUpperCase()}` : ''}</span>
              <Link to={`/biblioteca/libros/leer/${actual.version.libroId}`}><BookOpen size={16} aria-hidden="true"/>{t('catalog.readBook')}</Link>
            </footer>
          </article>}
        </section>
      </div>
      {volverArriba && <button type="button" className="catalogo__arriba" aria-label={t('catalog.toTop')} title={t('catalog.toTop')}
        onClick={() => document.querySelector<HTMLElement>('.app-layout-content')?.scrollTo({ top: 0, behavior: 'smooth' })}><ArrowUp size={21} aria-hidden="true"/></button>}
    </div>
  </AppLayout>
}
