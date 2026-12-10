import { Icon } from './ui'

/* The Features page: modules grouped by what people come to do. */
const groups = [
  ['Money and faith', ['islamic', 'takaful', 'smart-money']],
  ['Campus life', ['id', 'campus', 'education-fund']],
  ['Buy and share', ['market', 'business', 'family']],
]
const rows = ['companion']

export function FeatureTrays({list, go, dark}) {
  const find = slug => list.find(row => row[3] === slug)
  const placed = [...groups.flatMap(group => group[1]), ...rows]
  const others = list.filter(row => !placed.includes(row[3])).map(row => row[3])
  const art = slug => <img className="module-tile-art" src={'/masrif/module-' + slug + (dark ? '-dark' : '-light') + '.svg'} width="64" height="64" alt=""/>
  return <div className="module-trays">
    {[...groups, ['More', others]].map(([title, slugs]) => {
      const shown = slugs.map(find).filter(Boolean)
      return shown.length > 0 && <section className="tray" key={title} aria-label={title}><h2>{title}</h2>
        <div className="tray-grid">{shown.map(([name, , , slug]) => <button type="button" className="tray-tile" key={slug} onClick={() => go('/modules/' + slug)}>{art(slug)}<span>{name.replace(/^SKEB /, '')}</span></button>)}</div>
      </section>
    })}
    {rows.map(find).filter(Boolean).map(([name, description, , slug]) => <button type="button" className="tray-row" key={slug} onClick={() => go('/modules/' + slug)}>{art(slug)}<span><strong>{name}</strong><small>{description}</small></span><Icon name="chevron" size={16}/></button>)}
  </div>
}
