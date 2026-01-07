export type WindowType = "session" | "weekly" | "daily" | "credits" | "custom";

export interface QuotaWindow {
  type: WindowType;
  used: number;
  limit: number | null;
  remaining: number | null;
  resetAt: string | null;
  windowStart?: string | null;
  windowEnd?: string | null;
  unit: "tokens" | "credits" | "usd" | "requests" | "unknown";
}

export interface CostUsagePoint {
  ts: string;
  tokens?: number;
  costUsd?: number;
  requests?: number;
  model?: string;
  source?: "cli" | "web" | "api" | "cache";
}

export type ProviderStatus =
  | "ok"
  | "stale"
  | "offline"
  | "error"
  | "rate_limited"
  | "auth_required";

export interface ProviderQuotaSnapshot {
  providerId: "codex" | "gemini" | "opencode" | "copilot";
  accountLabel?: string;
  windows: QuotaWindow[];
  creditsRemaining?: number | null;
  resetHints?: string[];
  history: CostUsagePoint[];
  status: ProviderStatus;
  statusMessage?: string;
  lastUpdated: string;
  nextPollAt?: string;
  source: "cli" | "web" | "api" | "mixed";
}

export interface ProviderError {
  status: ProviderStatus;
  message: string;
}