import { BrowserWindow, screen, ipcMain } from "electron";
import * as path from "path";
import { ProviderQuotaSnapshot } from "../model/quota";

let panelWindow: BrowserWindow | null = null;
let refreshCallback: (() => void) | null = null;

export function createPanelWindow(onRefresh?: () => void): BrowserWindow {
  refreshCallback = onRefresh || null;
  
  panelWindow = new BrowserWindow({
    width: 380,
    height: 420,
    show: false,
    frame: false,
    resizable: false,
    transparent: false,
    alwaysOnTop: true,
    skipTaskbar: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, "preload.js")
    }
  });

  panelWindow.loadURL("data:text/html;charset=utf-8," + encodeURIComponent(renderHtml()));
  
  // Hide panel when it loses focus
  panelWindow.on("blur", () => {
    panelWindow?.hide();
  });

  return panelWindow;
}

export function togglePanel(): void {
  if (!panelWindow) return;
  if (panelWindow.isVisible()) {
    panelWindow.hide();
    return;
  }

  const { width, height } = panelWindow.getBounds();
  const display = screen.getPrimaryDisplay();
  const x = display.workArea.x + display.workArea.width - width - 12;
  const y = display.workArea.y + display.workArea.height - height - 12;
  panelWindow.setPosition(x, y, false);
  panelWindow.show();
  panelWindow.focus();
}

export function updatePanel(snapshots: ProviderQuotaSnapshot[]): void {
  if (!panelWindow) return;
  panelWindow.webContents.send("providers-update", snapshots);
}

export function setupPanelIpc(onRefresh: () => void): void {
  ipcMain.on("request-refresh", () => {
    onRefresh();
  });
}

function renderHtml(): string {
  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>TaskbarTokens</title>
  <style>
    * {
      box-sizing: border-box;
    }
    body {
      font-family: "Segoe UI", -apple-system, BlinkMacSystemFont, sans-serif;
      margin: 0;
      padding: 0;
      background: #1a1a2e;
      color: #e8e8e8;
      font-size: 13px;
      user-select: none;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding: 12px 16px 8px;
      border-bottom: 1px solid #2a2a4a;
    }
    .header h1 {
      font-size: 14px;
      font-weight: 600;
      margin: 0;
      color: #fff;
    }
    .refresh-btn {
      background: none;
      border: none;
      color: #888;
      cursor: pointer;
      font-size: 16px;
      padding: 4px 8px;
      border-radius: 4px;
    }
    .refresh-btn:hover {
      background: #2a2a4a;
      color: #fff;
    }
    .providers {
      padding: 8px 12px;
      overflow-y: auto;
      max-height: 360px;
    }
    .card {
      background: #252542;
      border-radius: 10px;
      padding: 12px 14px;
      margin-bottom: 10px;
    }
    .card-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 10px;
    }
    .provider-name {
      font-weight: 600;
      font-size: 14px;
      text-transform: capitalize;
    }
    .status-badge {
      font-size: 10px;
      padding: 2px 8px;
      border-radius: 10px;
      font-weight: 500;
    }
    .status-ok { background: #2d5a3d; color: #7deb9a; }
    .status-error { background: #5a2d2d; color: #eb7d7d; }
    .status-auth_required { background: #5a4a2d; color: #ebcf7d; }
    .status-stale { background: #4a4a2d; color: #cfcf7d; }
    .status-offline { background: #3a3a3a; color: #999; }
    
    .usage-row {
      margin-bottom: 8px;
    }
    .usage-label {
      display: flex;
      justify-content: space-between;
      font-size: 11px;
      color: #aaa;
      margin-bottom: 4px;
    }
    .usage-value {
      font-weight: 600;
      color: #fff;
    }
    .progress-bar {
      height: 6px;
      background: #1a1a2e;
      border-radius: 3px;
      overflow: hidden;
    }
    .progress-fill {
      height: 100%;
      border-radius: 3px;
      transition: width 0.3s ease;
    }
    .progress-low { background: linear-gradient(90deg, #4ade80, #22c55e); }
    .progress-medium { background: linear-gradient(90deg, #fbbf24, #f59e0b); }
    .progress-high { background: linear-gradient(90deg, #f87171, #ef4444); }
    
    .hints {
      font-size: 11px;
      color: #888;
      margin-top: 8px;
      line-height: 1.4;
    }
    .hint-item {
      display: inline-block;
      background: #1a1a2e;
      padding: 2px 8px;
      border-radius: 4px;
      margin: 2px 4px 2px 0;
    }
    
    .last-updated {
      font-size: 10px;
      color: #666;
      text-align: right;
      margin-top: 6px;
    }
    
    .loading {
      text-align: center;
      padding: 40px;
      color: #666;
    }
    
    .no-data {
      text-align: center;
      padding: 20px;
      color: #666;
      font-style: italic;
    }
  </style>
</head>
<body>
  <div class="header">
    <h1>TaskbarTokens</h1>
    <button class="refresh-btn" id="refresh-btn" title="Refresh">&#x21bb;</button>
  </div>
  <div class="providers" id="providers">
    <div class="loading">Loading providers...</div>
  </div>
  
  <script>
    const providersEl = document.getElementById("providers");
    const refreshBtn = document.getElementById("refresh-btn");
    
    refreshBtn.addEventListener("click", () => {
      if (window.taskbarTokens) {
        window.taskbarTokens.requestRefresh();
        refreshBtn.style.transform = "rotate(360deg)";
        setTimeout(() => refreshBtn.style.transform = "", 500);
      }
    });
    
    function formatNumber(n) {
      if (n >= 1000000000) return (n / 1000000000).toFixed(1) + "B";
      if (n >= 1000000) return (n / 1000000).toFixed(1) + "M";
      if (n >= 1000) return (n / 1000).toFixed(1) + "K";
      return n.toString();
    }
    
    function formatRelativeTime(isoString) {
      if (!isoString) return "";
      const date = new Date(isoString);
      const now = new Date();
      const diffMs = date.getTime() - now.getTime();
      
      if (diffMs < 0) {
        const pastMins = Math.abs(Math.floor(diffMs / 60000));
        if (pastMins < 1) return "just now";
        if (pastMins < 60) return pastMins + "m ago";
        const pastHours = Math.floor(pastMins / 60);
        if (pastHours < 24) return pastHours + "h ago";
        return Math.floor(pastHours / 24) + "d ago";
      }
      
      const futureMins = Math.floor(diffMs / 60000);
      if (futureMins < 60) return "in " + futureMins + "m";
      const futureHours = Math.floor(futureMins / 60);
      if (futureHours < 24) return "in " + futureHours + "h";
      return "in " + Math.floor(futureHours / 24) + "d";
    }
    
    function getProgressClass(percent) {
      if (percent < 50) return "progress-low";
      if (percent < 80) return "progress-medium";
      return "progress-high";
    }
    
    function renderProviders(providers) {
      if (!providers || providers.length === 0) {
        providersEl.innerHTML = '<div class="no-data">No provider data available</div>';
        return;
      }
      
      providersEl.innerHTML = providers.map(p => {
        const statusClass = "status-" + p.status;
        
        let windowsHtml = "";
        if (p.windows && p.windows.length > 0) {
          windowsHtml = p.windows.map(w => {
            let percent = 0;
            let valueText = "";
            
            if (w.limit !== null && w.limit > 0) {
              percent = Math.min(100, Math.round((w.used / w.limit) * 100));
              valueText = percent + "% used";
            } else {
              valueText = formatNumber(w.used) + " " + w.unit;
            }
            
            const typeLabel = w.type.charAt(0).toUpperCase() + w.type.slice(1);
            const resetText = w.resetAt ? " - Resets " + formatRelativeTime(w.resetAt) : "";
            
            return '<div class="usage-row">' +
              '<div class="usage-label">' +
                '<span>' + typeLabel + resetText + '</span>' +
                '<span class="usage-value">' + valueText + '</span>' +
              '</div>' +
              (w.limit !== null ? 
                '<div class="progress-bar">' +
                  '<div class="progress-fill ' + getProgressClass(percent) + '" style="width: ' + percent + '%"></div>' +
                '</div>' : '') +
            '</div>';
          }).join("");
        }
        
        let hintsHtml = "";
        if (p.resetHints && p.resetHints.length > 0) {
          hintsHtml = '<div class="hints">' + 
            p.resetHints.map(h => '<span class="hint-item">' + h + '</span>').join("") +
          '</div>';
        }
        
        const lastUpdated = p.lastUpdated ? formatRelativeTime(p.lastUpdated) : "";
        
        return '<div class="card">' +
          '<div class="card-header">' +
            '<span class="provider-name">' + p.providerId + '</span>' +
            '<span class="status-badge ' + statusClass + '">' + p.status.replace("_", " ") + '</span>' +
          '</div>' +
          windowsHtml +
          hintsHtml +
          (lastUpdated ? '<div class="last-updated">Updated ' + lastUpdated + '</div>' : '') +
        '</div>';
      }).join("");
    }
    
    if (window.taskbarTokens) {
      window.taskbarTokens.onUpdate(renderProviders);
    } else {
      providersEl.innerHTML = '<div class="no-data">IPC not available</div>';
    }
  </script>
</body>
</html>`;
}
