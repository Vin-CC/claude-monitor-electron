interface Props { modelTotals: Record<string, number>; }

const EMOJI: Record<string, string> = { opus: '🟣', sonnet: '🔵', haiku: '🟢' };
function emoji(m: string) { for (const [k, v] of Object.entries(EMOJI)) if (m.includes(k)) return v; return '⚪'; }
function name(m: string) {
  if (m.includes('opus')) return 'Claude Opus';
  if (m.includes('sonnet')) return 'Claude Sonnet';
  if (m.includes('haiku')) return 'Claude Haiku';
  return m;
}

export default function ModelBreakdown({ modelTotals }: Props) {
  const entries = Object.entries(modelTotals).sort(([, a], [, b]) => b - a);
  const total = Object.values(modelTotals).reduce((s, v) => s + v, 0);
  if (!entries.length) return null;

  return (
    <div className="model-section">
      <div className="section-label">BY MODEL (30D)</div>
      {entries.map(([model, cost]) => (
        <div key={model} className="model-row">
          <span className="model-name">{emoji(model)} {name(model)}</span>
          <div className="model-bar-wrap">
            <div className="model-bar" style={{ width: `${total > 0 ? (cost / total) * 100 : 0}%` }} />
          </div>
          <span className="model-cost">${cost.toFixed(4)}</span>
        </div>
      ))}
    </div>
  );
}
