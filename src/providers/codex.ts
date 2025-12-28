import { ProviderConfig } from "../config/defaults";
import { ProviderQuotaSnapshot } from "../model/quota";
import { runNative } from "../runners/native";
import { runWsl } from "../runners/wsl";

export async function pollCodex(config: ProviderConfig): Promise<ProviderQuotaSnapshot> {
  const runner = config.preferWsl ? runWsl : runNative;
  const { stdout, stderr, code } = await runner("codex", ["/status"]);
  if (code !== 0) {
    return {
      providerId: "codex",
      windows: [],
      history: [],
      status: "error",
      statusMessage: stderr || "codex /status failed",
      lastUpdated: new Date().toISOString(),
      source: config.source
    };
  }

  return parseCodex(stdout, config.source);
}

function parseCodex(raw: string, source: ProviderConfig["source"]): ProviderQuotaSnapshot {
  const lines = raw.split(/\r?\n/).filter(Boolean).slice(0, 5);
  return {
    providerId: "codex",
    windows: [],
    history: [],
    status: "ok",
    resetHints: lines,
    lastUpdated: new Date().toISOString(),
    source
  };
}