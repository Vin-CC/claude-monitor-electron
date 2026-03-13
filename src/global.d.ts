export {};
declare global {
  interface Window {
    api: {
      getBalance: () => Promise<{ balance?: number; currency?: string; error?: string }>;
      getCosts: (days: number) => Promise<{ date: string; model: string; cost: number }[]>;
      getSettings: () => Promise<{ configured: boolean; alertThreshold: number; refreshInterval: number; keyPrefix: string }>;
      saveSettings: (s: unknown) => Promise<{ ok: boolean }>;
      getHistory: () => Promise<{ ts: string; balance: number }[]>;
      openSettings: () => void;
      testNotify: () => Promise<{ ok: boolean }>;
      onDataUpdate: (cb: (data: unknown) => void) => () => void;
    };
  }
}
