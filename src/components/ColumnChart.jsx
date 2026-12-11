export default function ColumnChart({ data }) {
  const max = Math.max(1, ...data.flatMap((d) => [d.submitted, d.resolved]));
  const step = Math.ceil(data.length / 8);
  return (
    <div>
      <div className="chart-legend">
        <span><i className="dot submitted" /> Submitted</span>
        <span><i className="dot resolved" /> Resolved</span>
      </div>
      <div className="column-chart" role="img" aria-label="Complaints submitted and resolved per period">
        {data.map((d, i) => (
          <div className="column" key={d.key}>
            <div className="column-pair">
              <div className="column-bar submitted" style={{ height: `${(d.submitted / max) * 100}%` }} title={`${d.label}: ${d.submitted} submitted`}>
                {d.submitted > 0 && <span>{d.submitted}</span>}
              </div>
              <div className="column-bar resolved" style={{ height: `${(d.resolved / max) * 100}%` }} title={`${d.label}: ${d.resolved} resolved`}>
                {d.resolved > 0 && <span>{d.resolved}</span>}
              </div>
            </div>
            <small>{i % step === 0 ? d.label : ""}</small>
          </div>
        ))}
      </div>
    </div>
  );
}
