import { app, BrowserWindow, Tray, Menu, ipcMain, screen, Notification } from 'electron';
import path from 'path';
import { readConfig, writeConfig, isConfigured } from './config';
import { getCreditBalance, getCostReport } from './api';
import { saveBalance, getDailyCosts, getBalanceHistory, upsertCost } from './db';
import { notify } from './notify';

// Empêcher plusieurs instances
if (!app.requestSingleInstanceLock()) { app.quit(); process.exit(0); }

let tray: Tray | null = null;
let popover: BrowserWindow | null = null;
let settingsWin: BrowserWindow | null = null;
let pollTimer: NodeJS.Timeout | null = null;

let lastData: {
  balance: number | null;
  costs: { date: string; model: string; cost: number }[];
  history: { ts: string; balance: number }[];
  configured: boolean;
  error?: string;
} = { balance: null, costs: [], history: [], configured: false };

const isDev = process.env.NODE_ENV === 'development';
const PRELOAD = path.join(__dirname, 'preload.js');
const RENDERER_URL = isDev
  ? 'http://localhost:5173'
  : `file://${path.join(__dirname, '../out/index.html')}`;

// ─── Icônes tray ──────────────────────────────────────────────────────────
function getTrayIconPath(status: 'normal' | 'green' | 'yellow' | 'red'): string {
  return path.join(__dirname, `../assets/tray-${status}.png`);
}

function updateTrayIcon(balance: number | null, threshold: number) {
  if (!tray) return;
  if (balance === null) {
    tray.setImage(getTrayIconPath('normal'));
    tray.setToolTip('Claude Monitor — Loading...');
    return;
  }
  if (balance < threshold / 2) {
    tray.setImage(getTrayIconPath('red'));
    tray.setToolTip(`Claude Monitor — ⚠ $${balance.toFixed(2)}`);
  } else if (balance < threshold) {
    tray.setImage(getTrayIconPath('yellow'));
    tray.setToolTip(`Claude Monitor — Low: $${balance.toFixed(2)}`);
  } else {
    tray.setImage(getTrayIconPath('green'));
    tray.setToolTip(`Claude Monitor — $${balance.toFixed(2)}`);
  }
}

// ─── Fenêtre popover ───────────────────────────────────────────────────────
function createPopover() {
  popover = new BrowserWindow({
    width: 380,
    height: 520,
    show: false,
    frame: false,
    resizable: false,
    transparent: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    webPreferences: { preload: PRELOAD, contextIsolation: true, nodeIntegration: false },
  });
  popover.loadURL(RENDERER_URL);
  popover.on('blur', () => {
    if (popover && !settingsWin?.isFocused()) popover.hide();
  });
}

function showPopover() {
  if (!popover || popover.isDestroyed()) createPopover();
  if (!popover) return;

  const trayBounds = tray?.getBounds() ?? { x: 0, y: 0, width: 22, height: 22 };
  const display = screen.getDisplayNearestPoint({ x: trayBounds.x, y: trayBounds.y });
  const { workArea } = display;

  let x = Math.round(trayBounds.x + trayBounds.width / 2 - 380 / 2);
  let y = trayBounds.y > workArea.height / 2
    ? trayBounds.y - 520 - 8
    : trayBounds.y + trayBounds.height + 8;

  x = Math.max(workArea.x, Math.min(x, workArea.x + workArea.width - 380));
  y = Math.max(workArea.y, y);

  popover.setBounds({ x, y, width: 380, height: 520 });
  popover.show();
  popover.focus();
  popover.webContents.send('data-update', lastData);
}

// ─── Fenêtre settings ──────────────────────────────────────────────────────
function openSettings() {
  if (settingsWin && !settingsWin.isDestroyed()) { settingsWin.focus(); return; }
  settingsWin = new BrowserWindow({
    width: 500,
    height: 420,
    title: 'Claude Monitor — Settings',
    resizable: false,
    webPreferences: { preload: PRELOAD, contextIsolation: true, nodeIntegration: false },
  });
  settingsWin.loadURL(RENDERER_URL + '#/settings');
  settingsWin.on('closed', () => { settingsWin = null; });
}

// ─── Polling Anthropic API ─────────────────────────────────────────────────
async function poll() {
  const config = readConfig();
  if (!isConfigured()) {
    lastData = { ...lastData, configured: false };
    return;
  }

  try {
    const [balanceRes, costsRes] = await Promise.all([
      getCreditBalance(config.adminKey),
      getCostReport(config.adminKey, 30),
    ]);

    const balance = parseFloat(balanceRes.available_credit);

    saveBalance(balance);
    for (const bucket of costsRes.data) {
      const date = bucket.starting_at.split('T')[0];
      for (const r of bucket.results) {
        upsertCost(date, r.model || 'unknown', parseFloat(r.amount) || 0);
      }
    }

    if (balance < config.alertThreshold / 2) {
      notify('⚠ Claude Credits Critical', `Balance: $${balance.toFixed(2)} — Recharge needed!`);
    } else if (balance < config.alertThreshold) {
      notify('Claude Credits Low', `Balance: $${balance.toFixed(2)} — Below threshold $${config.alertThreshold}`);
    }

    lastData = {
      balance,
      costs: getDailyCosts(30),
      history: getBalanceHistory(7),
      configured: true,
    };

    updateTrayIcon(balance, config.alertThreshold);
    popover?.webContents.send('data-update', lastData);

  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    lastData = { ...lastData, configured: true, error: msg };
    popover?.webContents.send('data-update', lastData);
  }
}

function startPolling() {
  if (pollTimer) clearInterval(pollTimer);
  const config = readConfig();
  poll();
  pollTimer = setInterval(poll, config.refreshInterval * 1000);
}

// ─── IPC handlers ─────────────────────────────────────────────────────────
ipcMain.handle('get-balance', async () => {
  const config = readConfig();
  if (!isConfigured()) return { error: 'not_configured' };
  try {
    const res = await getCreditBalance(config.adminKey);
    return { balance: parseFloat(res.available_credit), currency: res.currency };
  } catch (e) { return { error: e instanceof Error ? e.message : String(e) }; }
});

ipcMain.handle('get-costs', async (_, days: number) => getDailyCosts(days || 30));

ipcMain.handle('get-history', async () => getBalanceHistory(7));

ipcMain.handle('get-settings', () => {
  const c = readConfig();
  return {
    configured: isConfigured(),
    alertThreshold: c.alertThreshold,
    refreshInterval: c.refreshInterval,
    keyPrefix: c.adminKey ? c.adminKey.substring(0, 20) + '...' : '',
  };
});

ipcMain.handle('save-settings', async (_, settings: { adminKey?: string; alertThreshold?: number; refreshInterval?: number }) => {
  writeConfig(settings);
  startPolling();
  return { ok: true };
});

ipcMain.handle('test-notify', () => {
  notify('Claude Monitor', 'Test notification ✓ — Working!');
  return { ok: true };
});

ipcMain.on('open-settings', () => openSettings());

// ─── App lifecycle ─────────────────────────────────────────────────────────
app.whenReady().then(async () => {
  app.setName('Claude Monitor');

  tray = new Tray(path.join(__dirname, '../assets/tray-normal.png'));
  tray.setToolTip('Claude Monitor');

  const contextMenu = Menu.buildFromTemplate([
    { label: 'Open Dashboard', click: showPopover },
    { label: 'Settings', click: openSettings },
    { type: 'separator' },
    { label: 'Refresh Now', click: () => poll() },
    { type: 'separator' },
    { label: 'Quit', click: () => app.quit() },
  ]);

  tray.on('click', () => {
    if (popover?.isVisible()) { popover.hide(); } else { showPopover(); }
  });
  tray.on('right-click', () => tray?.popUpContextMenu(contextMenu));

  createPopover();
  startPolling();
});

app.on('window-all-closed', (e: Event) => e.preventDefault());
app.on('before-quit', () => {
  popover?.destroy();
  settingsWin?.destroy();
});
