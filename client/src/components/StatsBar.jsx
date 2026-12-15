import { STATUSES } from '../api';

export default function StatsBar({ stats, active, onSelect }) {
  if (!stats) return null;
  return (
    <div className="stats">
      <button className={`stat ${active === '' ? 'active' : ''}`} onClick={() => onSelect('')}>
        <strong>{stats.Total}</strong>
        <span>Total</span>
      </button>
      {STATUSES.map((s) => (
        <button
          key={s}
          className={`stat ${active === s ? 'active' : ''}`}
          onClick={() => onSelect(active === s ? '' : s)}
        >
          <strong>{stats[s]}</strong>
          <span>{s}</span>
        </button>
      ))}
    </div>
  );
}
