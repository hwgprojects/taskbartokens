import { ProviderConfig } from "../config/defaults";
import { ProviderQuotaSnapshot } from "../model/quota";

export interface ProviderPoller {
  id: "codex" | "gemini" | "opencode" | "copilot";
  poll: (config: ProviderConfig) => Promise<ProviderQuotaSnapshot>;
}