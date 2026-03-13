import CreditBalance from './CreditBalance';
import CostChart from './CostChart';
import ModelBreakdown from './ModelBreakdown';

interface Props {
  data: {
    balance: number | null;
    costs: { date: string; model: string; cost: number }[];
    configured: boolean;
    error?: string;
  };
  settings: { alertThreshold: number; configured: boolean; keyPrefix: string } | null;
  loading: boolean;
  onRefresh: () => void;
  onSettings: () => void;
}

export default function Dashboard({ data, settings, loading, onRefresh, onSettings }: Props) {
  const { balance, costs, configured, error } = data;

  const today = new Date().toISOString().split('T')[0];
  const todayCost = costs.filter(c => c.date === today).reduce((s, c) => s + c.cost, 0);
  const totalCost = costs.reduce((s, c) => s + c.cost, 0);
  const modelTotals = costs.reduce((acc, c) => {
    acc[c.model] = (acc[c.model] || 0) + c.cost;
    return acc;
  }, {} as Record<string, number>);

  if (!configured || !settings?.configured) {
    return (
      <div className="dashboard not-configured">
        <div className="header">
          <div className="logo">⚡ Claude Monitor</div>
        </div>
        <div className="setup-prompt">
          <div className="setup-icon">🔑</div>
          <h2>Setup Required</h2>
          <p>Enter your Anthropic Admin API key to start monitoring.</p>
          <button className="btn-primary" onClick={onSettings}>
            Open Settings
          </button>
          <small>
            Get your key at<br />
            <a href="https://console.anthropic.com/settings/admin-keys" target="_blank" rel="noreferrer">
              console.anthropic.com
            </a>
          </small>
        </div>
      </div>
    );
  }

  return (
    <div className="dashboard">
      <div className="header">
        <div className="logo">⚡ Claude Monitor</div>
        <div className="header-actions">
          <button className="icon-btn" onClick={onRefresh} title="Refresh" disabled={loading}>
            {loading ? '⟳' : '↻'}
          </button>
          <button className="icon-btn" onClick={onSettings} title="Settings">⚙</button>
        </div>
      </div>

      {error && <div className="error-banner">⚠ {error}</div>}

      <CreditBalance
        balance={balance}
        threshold={settings?.alertThreshold ?? 10}
        loading={loading}
      />

      <div className="stat-row">
        <div className="stat-mini">
          <span className="stat-label">Today</span>
          <span className="stat-value blue">${todayCost.toFixed(4)}</span>
        </div>
        <div className="stat-mini">
          <span className="stat-label">30 days</span>
          <span className="stat-value purple">${totalCost.toFixed(2)}</span>
        </div>
      </div>

      <CostChart costs={costs} />
      <ModelBreakdown modelTotals={modelTotals} />

      <div className="footer-bar">
        <span className="key-info">{settings.keyPrefix}</span>
      </div>
    </div>
  );
}
