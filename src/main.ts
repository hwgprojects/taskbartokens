import { app } from "electron";
import { initTray, updateTrayIcon } from "./app/tray";
import { createPanelWindow, togglePanel, updatePanel, setupPanelIpc } from "./app/panel";
import { AppState } from "./core/state";
import { loadSettings } from "./core/config";
import { providers } from "./providers";
import { Scheduler } from "./core/scheduler";

// Disable GPU acceleration for WSL2/headless environments
app.disableHardwareAcceleration();
app.commandLine.appendSwitch("disable-gpu");
app.commandLine.appendSwitch("disable-software-rasterizer");

let scheduler: Scheduler | null = null;

async function refreshOnce(state: AppState) {
  const settings = loadSettings();
  console.log("[TaskbarTokens] Refreshing providers...");
  
  for (const provider of providers) {
    const cfg = settings.providers[provider.id];
    if (!cfg?.enabled) {
      console.log(`[${provider.id}] Skipped (disabled)`);
      continue;
    }
    try {
      console.log(`[${provider.id}] Polling...`);
      const snapshot = await provider.poll(cfg);
      console.log(`[${provider.id}] Status: ${snapshot.status}`, snapshot.statusMessage || "");
      if (snapshot.windows.length > 0) {
        console.log(`[${provider.id}] Windows:`, JSON.stringify(snapshot.windows));
      }
      if (snapshot.resetHints && snapshot.resetHints.length > 0) {
        console.log(`[${provider.id}] Hints:`, snapshot.resetHints);
      }
      state.setSnapshot(provider.id, snapshot);
    } catch (err) {
      console.error(`[${provider.id}] Error:`, err);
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
  console.log("[TaskbarTokens] Refresh complete");
}

app.whenReady().then(() => {
  console.log("[TaskbarTokens] App ready, initializing...");
  
  const state = new AppState();
  const settings = loadSettings();
  console.log("[TaskbarTokens] Settings loaded:", JSON.stringify(settings.providers, null, 2));
  
  // Setup panel IPC before creating window
  setupPanelIpc(() => refreshOnce(state));
  createPanelWindow();

  const tray = initTray(
    () => refreshOnce(state),
    () => {},
    () => app.quit()
  );
  console.log("[TaskbarTokens] Tray initialized");

  tray.on("click", () => togglePanel());

  // Update both tray and panel when snapshots change
  state.on("snapshot", (snapshots) => {
    updateTrayIcon(snapshots);
    updatePanel(snapshots);
  });

  scheduler = new Scheduler(settings, providers, state);
  scheduler.start();
  
  // Do an immediate refresh
  refreshOnce(state);
  
  console.log("[TaskbarTokens] Scheduler started");
});

app.on("window-all-closed", () => {
  // Prevent app from quitting when all windows are closed (tray app behavior)
});
