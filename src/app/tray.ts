import { Menu, Tray, nativeImage } from "electron";
import { ProviderQuotaSnapshot } from "../model/quota";

let tray: Tray | null = null;

export function initTray(onRefresh: () => void, onOpenSettings: () => void, onQuit: () => void): Tray {
  const image = nativeImage.createEmpty();
  tray = new Tray(image);
  tray.setToolTip("TaskbarTokens");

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
  tray.setToolTip(buildTooltip(snapshots));
}

function buildTooltip(snapshots: ProviderQuotaSnapshot[]): string {
  if (snapshots.length === 0) return "TaskbarTokens";
  const lines = snapshots.map((s) => {
    const status = s.status;
    return `${s.providerId}: ${status}`;
  });
  return ["TaskbarTokens", ...lines].join("\n");
}