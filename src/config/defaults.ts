export type ProviderId = "codex" | "gemini" | "opencode" | "copilot";

export interface ProviderConfig {
  enabled: boolean;
  source: "cli" | "web" | "api" | "mixed";
  preferWsl: boolean;
}

export interface Settings {
  refreshIntervalMinutes: number;
  providers: Record<ProviderId, ProviderConfig>;
}

export const defaultSettings: Settings = {
  refreshIntervalMinutes: 5,
  providers: {
    codex: { enabled: true, source: "cli", preferWsl: false },
    gemini: { enabled: true, source: "cli", preferWsl: false },
    opencode: { enabled: true, source: "cli", preferWsl: false },
    copilot: { enabled: true, source: "cli", preferWsl: false }
  }
};