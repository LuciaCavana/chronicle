import type { ReactNode } from 'react'

import { parrafos } from '../../../lib/catalogoDatos'

/** Piezas visuales comunes de las fichas de los catálogos. */
export function Texto({ valor, className = 'catalogo__texto' }: { valor: unknown; className?: string }) {
  const ps = parrafos(valor)
  if (!ps.length) return null
  return <div className={className}>{ps.map((p, i) => <p key={i}>{p}</p>)}</div>
}

/** Bloque de la ficha con su título. */
export function Bloque({ titulo, children }: { titulo: string; children: ReactNode }) {
  return <section className="catalogo__bloque"><h3>{titulo}</h3>{children}</section>
}

/** Grilla de datos «etiqueta / valor». Los valores vacíos no se muestran. */
export function Datos({ filas }: { filas: [string, ReactNode][] }) {
  const visibles = filas.filter(([, v]) => v !== '' && v !== null && v !== undefined && v !== false)
  if (!visibles.length) return null
  return <dl className="catalogo__datos">{visibles.map(([etiqueta, valor]) => <div key={etiqueta}><dt>{etiqueta}</dt><dd>{valor}</dd></div>)}</dl>
}

/** Un rasgo, beneficio o acción: nombre en negrita, texto y una nota opcional. */
export function Entrada({ id, nombre, etiqueta, descripcion, nota, variante, children }: { id?: string; nombre: string; etiqueta?: string; descripcion?: unknown; nota?: string; variante?: 'destacada' | 'subclase'; children?: ReactNode }) {
  return <article id={id} className={`catalogo__entrada${variante ? ` catalogo__entrada--${variante}` : ''}`}>
    <header>{etiqueta && <span className="catalogo__etiqueta">{etiqueta}</span>}<strong>{nombre}</strong></header>
    <Texto valor={descripcion}/>
    {nota && <p className="catalogo__nota">{nota}</p>}
    {children}
  </article>
}

export function Chips({ valores }: { valores: string[] }) {
  if (!valores.length) return null
  return <span className="catalogo__chips">{valores.map(v => <span key={v} className="catalogo__chip">{v}</span>)}</span>
}
