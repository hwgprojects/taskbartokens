import { contextBridge, ipcRenderer } from "electron";

export interface ProviderData {
  providerId: string;
  accountLabel?: string;
  status: string;
  statusMessage?: string;
  windows: Array<{
    type: string;
    used: number;
    limit: number | null;
    remaining: number | null;
    resetAt: string | null;
    unit: string;
  }>;
  resetHints?: string[];
  lastUpdated: string;
}

contextBridge.exposeInMainWorld("taskbarTokens", {
  onUpdate: (callback: (providers: ProviderData[]) => void) => {
    ipcRenderer.on("providers-update", (_event, data) => callback(data));
  },
  requestRefresh: () => {
    ipcRenderer.send("request-refresh");
  }
});
