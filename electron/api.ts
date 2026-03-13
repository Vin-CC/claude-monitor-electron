const BASE = 'https://api.anthropic.com';
const VERSION = '2023-06-01';

async function req<T>(key: string, path: string, params: Record<string, string | string[]> = {}): Promise<T> {
  const url = new URL(BASE + path);
  Object.entries(params).forEach(([k, v]) =>
    Array.isArray(v) ? v.forEach(x => url.searchParams.append(`${k}[]`, x)) : url.searchParams.set(k, v)
  );
  const res = await fetch(url.toString(), {
    headers: { 'x-api-key': key, 'anthropic-version': VERSION }
  });
  if (!res.ok) throw new Error(`API ${res.status}: ${await res.text()}`);
  return res.json();
}

export interface CreditBalance { available_credit: string; currency: string; }
export interface CostBucket { starting_at: string; results: Array<{ model: string | null; amount: string }>; }
export interface CostReport { data: CostBucket[]; }

function startingAt(days: number) {
  const d = new Date(); d.setDate(d.getDate() - days);
  return d.toISOString().split('T')[0] + 'T00:00:00Z';
}

export const getCreditBalance = (key: string) =>
  req<CreditBalance>(key, '/v1/organizations/credit_balance');

export const getCostReport = (key: string, days = 30) =>
  req<CostReport>(key, '/v1/organizations/cost_report', {
    starting_at: startingAt(days), bucket_width: '1d', group_by: ['model'], limit: '100'
  });
