export default function AdminBarChart({ title, items, valueLabel = 'records' }) {
  const maximum = Math.max(1, ...items.map((item) => item.count || 0));
  return (
    <section className="admin-panel">
      <h2>{title}</h2>
      {items.length === 0 ? <p className="muted">No data for this period.</p> : (
        <div className="admin-chart-list">
          {items.map((item) => (
            <div className="admin-chart-row" key={item.key || item.label}>
              <span title={item.label}>{item.label}</span>
              <div className="admin-chart-track">
                <i style={{ width: `${((item.count || 0) / maximum) * 100}%` }} />
              </div>
              <strong>{item.count || 0}</strong>
            </div>
          ))}
        </div>
      )}
      <span className="admin-chart-caption">{valueLabel}</span>
    </section>
  );
}
