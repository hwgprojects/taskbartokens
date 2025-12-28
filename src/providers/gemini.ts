import { ProviderConfig } from "../config/defaults";
import { ProviderQuotaSnapshot } from "../model/quota";
import { runNative } from "../runners/native";
import { runWsl } from "../runners/wsl";

export async function pollGemini(config: ProviderConfig): Promise<ProviderQuotaSnapshot> {
  const runner = config.preferWsl ? runWsl : runNative;
  const { stdout, stderr, code } = await runner("gemini", ["--quota", "--format", "json"]);
  if (code !== 0) {
    return {
      providerId: "gemini",
      windows: [],
      history: [],
      status: "error",
      statusMessage: stderr || "gemini quota failed",
      lastUpdated: new Date().toISOString(),
      source: config.source
    };
  }

  return parseGemini(stdout, config.source);
}

function parseGemini(raw: string, source: ProviderConfig["source"]): ProviderQuotaSnapshot {
  // TODO: parse official JSON once confirmed.
  return {
    providerId: "gemini",
    windows: [],
    history: [],
    status: "ok",
    resetHints: [raw.slice(0, 200)],
    lastUpdated: new Date().toISOString(),
    source
  };
}