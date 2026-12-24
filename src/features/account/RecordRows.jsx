import {money} from '../../lib/demo'
import {Icon} from '../../components/ui'

export function RecordRows({items, open}) {
  return items.length ? (
    <div className="records">
      {items.map(item => (
        <button className="record" key={item.id} onClick={() => open(item)}>
          <span className={'tile-icon ' + (item.amount > 0 ? 'incoming' : 'outgoing')}>
            <Icon name={item.amount > 0 ? 'in' : 'out'} />
          </span>
          <span>
            <strong>{item.name}</strong>
            <small>
              {item.date} · {item.status || item.category}
            </small>
          </span>
          <strong className="record-amount">
            {item.amount > 0 ? '+' : '−'}
            {money(Math.abs(item.amount))}
          </strong>
        </button>
      ))}
    </div>
  ) : (
    <p className="notice">No matching transactions.</p>
  )
}
