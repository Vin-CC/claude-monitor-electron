import { useState } from 'react';

interface Props {
  settings: { alertThreshold: number; refreshInterval: number; keyPrefix: string; configured: boolean } | null;
  onSave: (s: { adminKey?: string; alertThreshold: number; refreshInterval: number }) => void;
  onCancel: () => void;
}

export default function Settings({ settings, onSave, onCancel }: Props) {
  const [key, setKey] = useState('');
  const [threshold, setThreshold] = useState(settings?.alertThreshold ?? 10);
  const [interval, setIntervalVal] = useState(settings?.refreshInterval ?? 300);

  return (
    <div className="settings-page">
      <div className="settings-header">
        <h1>⚙ Settings</h1>
      </div>

      <div className="settings-form">
        <div className="field">
          <label>Admin API Key</label>
          <input
            type="password"
            placeholder={settings?.keyPrefix || 'sk-ant-admin-...'}
            value={key}
            onChange={e => setKey(e.target.value)}
          />
          <small>
            Leave empty to keep current key.<br />
            <a href="https://console.anthropic.com/settings/admin-keys" target="_blank" rel="noreferrer">
              Get your Admin key →
            </a>
          </small>
        </div>

        <div className="field-row">
          <div className="field">
            <label>Alert threshold ($)</label>
            <input
              type="number"
              min="0"
              step="1"
              value={threshold}
              onChange={e => setThreshold(+e.target.value)}
            />
          </div>
          <div className="field">
            <label>Refresh (seconds)</label>
            <input
              type="number"
              min="60"
              step="60"
              value={interval}
              onChange={e => setIntervalVal(+e.target.value)}
            />
          </div>
        </div>

        <div className="settings-actions">
          <button className="btn-secondary" onClick={onCancel}>Cancel</button>
          <button
            className="btn-primary"
            onClick={() => onSave({
              ...(key ? { adminKey: key } : {}),
              alertThreshold: threshold,
              refreshInterval: interval
            })}
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
