import { ProviderConfig } from "../config/defaults";
import { ProviderQuotaSnapshot } from "../model/quota";
import { runNative } from "../runners/native";
import { runWsl } from "../runners/wsl";

export async function pollGemini(config: ProviderConfig): Promise<ProviderQuotaSnapshot> {
  const runner = config.preferWsl ? runWsl : runNative;
  
  // Check if gemini CLI is available and get version
  const { stdout, stderr, code } = await runner("gemini", ["--version"]);

  if (code !== 0) {
    const msg = stderr || stdout || "gemini not available";
    const notFound = /not found|command not found|no such file/i.test(msg);
    
    return {
      providerId: "gemini",
      windows: [],
      history: [],
      status: notFound ? "offline" : "error",
      statusMessage: msg.slice(0, 200),
      lastUpdated: new Date().toISOString(),
      source: config.source
    };
  }

  const version = stdout.trim();
  
  // Gemini CLI doesn't have a direct stats/usage command exposed
  // The /stats command mentioned in docs may be an in-session command
  // Users need to check AI Studio for quota info
  return {
    providerId: "gemini",
    windows: [],
    history: [],
    status: "ok",
    resetHints: [
      `CLI v${version}`,
      "Usage: check aistudio.google.com"
    ],
    lastUpdated: new Date().toISOString(),
    source: config.source
  };
}
