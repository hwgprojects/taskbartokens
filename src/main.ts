import { app } from "electron";
import { initTray, updateTrayIcon } from "./app/tray";
import { createPanelWindow, togglePanel } from "./app/panel";
import { AppState } from "./core/state";
import { loadSettings } from "./core/config";
import { providers } from "./providers";
import { Scheduler } from "./core/scheduler";

let scheduler: Scheduler | null = null;

async function refreshOnce(state: AppState) {
  const settings = loadSettings();
  for (const provider of providers) {
    const cfg = settings.providers[provider.id];
    if (!cfg?.enabled) continue;
    try {
      const snapshot = await provider.poll(cfg);
      state.setSnapshot(provider.id, snapshot);
    } catch (err) {
      state.setSnapshot(provider.id, {
        providerId: provider.id,
        windows: [],
        history: [],
        status: "error",
        statusMessage: err instanceof Error ? err.message : "refresh failed",
        lastUpdated: new Date().toISOString(),
        source: cfg.source
      });
    }
  }
}

app.whenReady().then(() => {
  const state = new AppState();
  const settings = loadSettings();
  createPanelWindow();

  const tray = initTray(
    () => refreshOnce(state),
    () => {},
    () => app.quit()
  );

  tray.on("click", () => togglePanel());

  state.on("snapshot", (snapshots) => updateTrayIcon(snapshots));

  scheduler = new Scheduler(settings, providers, state);
  scheduler.start();
});

app.on("window-all-closed", (e) => {
  e.preventDefault();
});