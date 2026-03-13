interface Props { balance: number | null; threshold: number; loading: boolean; }

export default function CreditBalance({ balance, threshold, loading }: Props) {
  const isLow = balance !== null && balance < threshold;
  const isCritical = balance !== null && balance < threshold / 2;
  const color = isCritical ? '#f85149' : isLow ? '#d29922' : '#3fb950';
  const status = isCritical ? '🔴 Critical' : isLow ? '🟡 Low' : '🟢 Good';

  return (
    <div className="credit-balance">
      <div className="balance-header">
        <span className="balance-label">CREDIT BALANCE</span>
        {balance !== null && <span className="status-badge">{status}</span>}
      </div>
      <div className="balance-amount" style={{ color }}>
        {loading && balance === null ? '—' : balance !== null ? `$${balance.toFixed(2)}` : '—'}
        <span className="currency">USD</span>
      </div>
      {balance !== null && (
        <div className="threshold-hint">Alert at ${threshold}</div>
      )}
    </div>
  );
}
