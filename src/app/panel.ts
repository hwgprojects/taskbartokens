import { BrowserWindow, screen } from "electron";

let panelWindow: BrowserWindow | null = null;

export function createPanelWindow(): BrowserWindow {
  panelWindow = new BrowserWindow({
    width: 360,
    height: 260,
    show: false,
    frame: false,
    resizable: false,
    transparent: false,
    alwaysOnTop: true,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true
    }
  });

  panelWindow.loadURL("data:text/html;charset=utf-8," + encodeURIComponent(renderHtml()));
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
}

function renderHtml(): string {
  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>TaskbarTokens</title>
  <style>
    body {
      font-family: "Segoe UI", Arial, sans-serif;
      margin: 0;
      padding: 12px;
      background: #f4f5f7;
    }
    h1 {
      font-size: 14px;
      margin: 0 0 8px;
    }
    .card {
      background: #ffffff;
      border: 1px solid #e0e0e0;
      border-radius: 8px;
      padding: 10px;
      margin-bottom: 8px;
    }
    .label {
      font-size: 12px;
      color: #555;
    }
  </style>
</head>
<body>
  <h1>TaskbarTokens</h1>
  <div class="card">
    <div class="label">Panel UI placeholder</div>
  </div>
</body>
</html>`;
}