import { useState, useEffect } from 'react';
import Dashboard from './components/Dashboard';
import Settings from './components/Settings';
import './styles/app.css';

type View = 'dashboard' | 'settings';

interface AppData {
  balance: number | null;
  costs: { date: string; model: string; cost: number }[];
  history: { ts: string; balance: number }[];
  configured: boolean;
  error?: string;
}

export default function App() {
  const [view, setView] = useState<View>(
    window.location.hash === '#/settings' ? 'settings' : 'dashboard'
  );
  const [data, setData] = useState<AppData>({
    balance: null, costs: [], history: [], configured: true
  });
  const [settings, setSettings] = useState<{
    configured: boolean;
    alertThreshold: number;
    refreshInterval: number;
    keyPrefix: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    window.api.getSettings().then(setSettings);
    const unsub = window.api.onDataUpdate((d: unknown) => setData(d as AppData));
    loadData();
    return unsub;
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [balRes, costsRes, histRes] = await Promise.all([
        window.api.getBalance(),
        window.api.getCosts(30),
        window.api.getHistory(),
      ]);
      setData(prev => ({
        ...prev,
        balance: balRes.balance ?? null,
        costs: costsRes,
        history: histRes,
        configured: !balRes.error?.includes('not_configured'),
        error: balRes.error,
      }));
    } finally {
      setLoading(false);
    }
  }

  if (view === 'settings') {
    return <Settings
      settings={settings}
      onSave={async (s) => {
        await window.api.saveSettings(s);
        const updated = await window.api.getSettings();
        setSettings(updated);
        setView('dashboard');
      }}
      onCancel={() => setView('dashboard')}
    />;
  }

  return (
    <Dashboard
      data={data}
      settings={settings}
      loading={loading}
      onRefresh={loadData}
      onSettings={() => {
        if (window.location.hash === '#/settings') return;
        window.api.openSettings();
      }}
    />
  );
}
