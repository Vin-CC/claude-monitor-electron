import fs from 'fs';
import path from 'path';
import os from 'os';

const CONFIG_DIR = path.join(os.homedir(), '.config', 'claude-monitor');
const CONFIG_FILE = path.join(CONFIG_DIR, 'config.json');

export interface Config {
  adminKey: string;
  alertThreshold: number;
  refreshInterval: number; // secondes
}

const DEFAULTS: Config = { adminKey: '', alertThreshold: 10, refreshInterval: 300 };

export function readConfig(): Config {
  try {
    if (!fs.existsSync(CONFIG_FILE)) return { ...DEFAULTS };
    return { ...DEFAULTS, ...JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf-8')) };
  } catch { return { ...DEFAULTS }; }
}

export function writeConfig(data: Partial<Config>): void {
  fs.mkdirSync(CONFIG_DIR, { recursive: true });
  fs.writeFileSync(CONFIG_FILE, JSON.stringify({ ...readConfig(), ...data }, null, 2));
}

export function isConfigured(): boolean {
  const c = readConfig();
  return !!c.adminKey && c.adminKey.startsWith('sk-ant-admin');
}
