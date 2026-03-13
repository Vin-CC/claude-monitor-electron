import { useEffect, useRef } from 'react';
import { Chart, CategoryScale, LinearScale, BarElement, Tooltip, Legend } from 'chart.js';

Chart.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

const COLORS: Record<string, string> = {
  opus: '#a371f7', sonnet: '#58a6ff', haiku: '#3fb950', unknown: '#8b949e'
};
function color(m: string): string {
  for (const [k, v] of Object.entries(COLORS)) if (m.includes(k)) return v;
  return '#8b949e';
}
function short(m: string): string {
  if (m.includes('opus')) return 'Opus';
  if (m.includes('sonnet')) return 'Sonnet';
  if (m.includes('haiku')) return 'Haiku';
  return m.slice(-6);
}

interface Props { costs: { date: string; model: string; cost: number }[]; }

export default function CostChart({ costs }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  const chart = useRef<Chart | null>(null);

  useEffect(() => {
    if (!ref.current) return;
    const days = 7;
    const labels: string[] = [];
    const now = new Date();
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now); d.setDate(d.getDate() - i);
      labels.push(d.toISOString().split('T')[0]);
    }
    const models = [...new Set(costs.map(c => c.model))];
    const datasets = models.map(m => ({
      label: short(m),
      data: labels.map(l => costs.filter(c => c.model === m && c.date === l).reduce((s, c) => s + c.cost, 0)),
      backgroundColor: color(m) + 'aa',
      borderColor: color(m),
      borderWidth: 1,
      stack: 's',
    }));

    chart.current?.destroy();
    chart.current = new Chart(ref.current, {
      type: 'bar',
      data: { labels, datasets },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { labels: { color: '#8b949e', boxWidth: 10, font: { size: 11 } } },
          tooltip: {
            backgroundColor: '#1c2128',
            borderColor: '#30363d',
            borderWidth: 1,
            titleColor: '#e6edf3',
            bodyColor: '#8b949e',
            callbacks: { label: ctx => ` ${ctx.dataset.label}: $${(ctx.parsed.y || 0).toFixed(4)}` }
          },
        },
        scales: {
          x: {
            stacked: true,
            grid: { color: '#21262d' },
            ticks: {
              color: '#8b949e',
              font: { size: 10 },
              callback: (_, i) => { const p = labels[i]?.split('-'); return p ? `${p[1]}/${p[2]}` : ''; }
            }
          },
          y: {
            stacked: true,
            grid: { color: '#21262d' },
            ticks: { color: '#8b949e', font: { size: 10 }, callback: v => `$${Number(v).toFixed(2)}` }
          },
        },
      },
    });
    return () => { chart.current?.destroy(); };
  }, [costs]);

  return (
    <div className="chart-section">
      <div className="section-label">7-DAY COST</div>
      <div className="chart-wrap"><canvas ref={ref} /></div>
    </div>
  );
}
