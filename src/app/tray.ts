import { Menu, Tray, nativeImage } from "electron";
import { ProviderQuotaSnapshot } from "../model/quota";

let tray: Tray | null = null;

function createDefaultIcon(): Electron.NativeImage {
  // Create a simple 16x16 icon with a colored square
  // This is a minimal PNG: 16x16 blue square
  const size = 16;
  const canvas = Buffer.alloc(size * size * 4);
  
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      // Blue color with slight gradient
      canvas[idx] = 66;      // R
      canvas[idx + 1] = 133; // G
      canvas[idx + 2] = 244; // B (Google blue)
      canvas[idx + 3] = 255; // A
    }
  }
  
  return nativeImage.createFromBuffer(canvas, {
    width: size,
    height: size
  });
}

function createStatusIcon(snapshots: ProviderQuotaSnapshot[]): Electron.NativeImage {
  const size = 16;
  const canvas = Buffer.alloc(size * size * 4);
  
  // Determine overall status color
  let r = 76, g = 175, b = 80; // Green (ok)
  
  if (snapshots.length === 0) {
    r = 158; g = 158; b = 158; // Gray (no data)
  } else {
    const hasError = snapshots.some(s => s.status === "error" || s.status === "auth_required");
    const hasWarning = snapshots.some(s => s.status === "stale" || s.status === "rate_limited");
    const allOffline = snapshots.every(s => s.status === "offline");
    
    if (hasError) {
      r = 244; g = 67; b = 54; // Red (error)
    } else if (hasWarning) {
      r = 255; g = 152; b = 0; // Orange (warning)
    } else if (allOffline) {
      r = 158; g = 158; b = 158; // Gray (offline)
    }
  }
  
  // Draw a simple filled circle
  const cx = size / 2;
  const cy = size / 2;
  const radius = 6;
  
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const dx = x - cx + 0.5;
      const dy = y - cy + 0.5;
      const dist = Math.sqrt(dx * dx + dy * dy);
      
      if (dist <= radius) {
        canvas[idx] = r;
        canvas[idx + 1] = g;
        canvas[idx + 2] = b;
        canvas[idx + 3] = 255;
      } else if (dist <= radius + 1) {
        // Anti-aliased edge
        const alpha = Math.max(0, 1 - (dist - radius)) * 255;
        canvas[idx] = r;
        canvas[idx + 1] = g;
        canvas[idx + 2] = b;
        canvas[idx + 3] = Math.round(alpha);
      } else {
        // Transparent
        canvas[idx] = 0;
        canvas[idx + 1] = 0;
        canvas[idx + 2] = 0;
        canvas[idx + 3] = 0;
      }
    }
  }
  
  return nativeImage.createFromBuffer(canvas, {
    width: size,
    height: size
  });
}

export function initTray(onRefresh: () => void, onOpenSettings: () => void, onQuit: () => void): Tray {
  const icon = createDefaultIcon();
  tray = new Tray(icon);
  tray.setToolTip("TaskbarTokens - Loading...");

  const menu = Menu.buildFromTemplate([
    { label: "Refresh now", click: onRefresh },
    { type: "separator" },
    { label: "Settings", click: onOpenSettings },
    { label: "Quit", click: onQuit }
  ]);
  tray.setContextMenu(menu);
  return tray;
}

export function updateTrayIcon(snapshots: ProviderQuotaSnapshot[]): void {
  if (!tray) return;
  
  const icon = createStatusIcon(snapshots);
  tray.setImage(icon);
  tray.setToolTip(buildTooltip(snapshots));
}

function buildTooltip(snapshots: ProviderQuotaSnapshot[]): string {
  if (snapshots.length === 0) return "TaskbarTokens - No data";
  
  const lines = snapshots.map((s) => {
    const window = s.windows[0];
    if (window && window.limit) {
      const pct = Math.round((window.used / window.limit) * 100);
      return `${s.providerId}: ${pct}% used`;
    }
    if (window) {
      return `${s.providerId}: ${window.used.toLocaleString()} ${window.unit}`;
    }
    return `${s.providerId}: ${s.status}`;
  });
  
  return ["TaskbarTokens", ...lines].join("\n");
}
