import { ProviderConfig } from "../config/defaults";
import { ProviderQuotaSnapshot } from "../model/quota";
import { runNative } from "../runners/native";
import { runWsl } from "../runners/wsl";

export async function pollOpenCode(config: ProviderConfig): Promise<ProviderQuotaSnapshot> {
  const runner = config.preferWsl ? runWsl : runNative;
  const { stdout, stderr, code } = await runner("opencode", ["--version"]);
  if (code !== 0) {
    return {
      providerId: "opencode",
      windows: [],
      history: [],
      status: "error",
      statusMessage: stderr || "opencode not available",
      lastUpdated: new Date().toISOString(),
      source: config.source
    };
  }

  return {
    providerId: "opencode",
    windows: [],
    history: [],
    status: "auth_required",
    statusMessage: "OpenCode usage polling not implemented",
    resetHints: [stdout.trim()],
    lastUpdated: new Date().toISOString(),
    source: config.source
  };
}