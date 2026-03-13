# ⚡ Claude Monitor

A self-hosted Electron system tray app for monitoring your Anthropic API credits in real time — a CostGoat alternative you run locally.

## Features

- 🖥 **System tray** — lives in your taskbar, zero distraction
- 💰 **Credit balance** — real-time display with color-coded status (green/yellow/red)
- 📊 **7-day cost chart** — stacked bar chart per model (Chart.js)
- 🤖 **Model breakdown** — Opus / Sonnet / Haiku usage split
- 🔔 **Desktop notifications** — alerts when balance drops below threshold
- 💾 **SQLite history** — local persistence in `~/.config/claude-monitor/`
- ⚙ **Settings window** — configure API key, threshold, refresh interval

## Requirements

- Linux (tested on Ubuntu/Debian)
- Node.js 18+
- An [Anthropic Admin API key](https://console.anthropic.com/settings/admin-keys) (`sk-ant-admin-...`)

## Setup

```bash
git clone https://github.com/Vin-CC/claude-monitor-electron.git
cd claude-monitor-electron
npm install
node scripts/create-icons.js   # generate tray icons
npm run build                  # compile TypeScript + Vite
npm start                      # launch
```

## Dev mode

```bash
npm run dev
```

## Build distributable

```bash
npm run dist   # produces AppImage + .deb in release/
```

## Configuration

On first launch, click the tray icon and go to **Settings**.

Enter your Admin API key from [console.anthropic.com/settings/admin-keys](https://console.anthropic.com/settings/admin-keys).

Config is stored at `~/.config/claude-monitor/config.json`.

## Architecture

```
electron/       Main process (Tray, IPC, API polling, SQLite)
src/            Renderer (React + Chart.js)
assets/         Tray icons (PNG 22×22)
scripts/        Icon generator (pure Node.js, no native deps)
```

## License

MIT — Vin-CC
