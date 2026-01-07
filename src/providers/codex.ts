import { ProviderConfig } from "../config/defaults";
import { ProviderQuotaSnapshot, QuotaWindow } from "../model/quota";
import { runNative } from "../runners/native";
import { runWsl } from "../runners/wsl";

export async function pollCodex(config: ProviderConfig): Promise<ProviderQuotaSnapshot> {
  const runner = config.preferWsl ? runWsl : runNative;
  
  // First check login status
  const { stdout, stderr, code } = await runner("codex", ["login", "status"]);

  if (code !== 0) {
    const msg = stderr || stdout || "codex not available";
    const notFound = /not found|command not found|no such file/i.test(msg);
    const notAuth = /not logged|login required/i.test(msg);
    
    return {
      providerId: "codex",
      windows: [],
      history: [],
      status: notFound ? "offline" : notAuth ? "auth_required" : "error",
      statusMessage: msg.slice(0, 200),
      lastUpdated: new Date().toISOString(),
      source: config.source
    };
  }

  // Parse login status for account label
  const loginInfo = stdout.trim();
  let accountLabel: string | undefined;
  if (/chatgpt/i.test(loginInfo)) {
    accountLabel = "ChatGPT";
  } else if (/api.?key/i.test(loginInfo)) {
    accountLabel = "API Key";
  }

  // Try to read usage from recent session files via shell command
  const usageData = await readCodexSessionUsage(runner);
  
  if (usageData) {
    return buildCodexSnapshot(usageData, accountLabel, config.source);
  }

  // Fallback if no session data found
  return {
    providerId: "codex",
    accountLabel,
    windows: [],
    history: [],
    status: "ok",
    resetHints: [loginInfo, "No recent session data"],
    lastUpdated: new Date().toISOString(),
    source: config.source
  };
}

interface CodexRateLimits {
  primary?: { used_percent: number; window_minutes: number; resets_at: number };
  secondary?: { used_percent: number; window_minutes: number; resets_at: number };
  credits?: { has_credits: boolean; unlimited: boolean; balance: number | null };
  plan_type?: string | null;
}

interface CodexTokenUsage {
  input_tokens: number;
  cached_input_tokens: number;
  output_tokens: number;
  reasoning_output_tokens: number;
  total_tokens: number;
}

interface CodexUsageData {
  rateLimits: CodexRateLimits;
  tokenUsage?: CodexTokenUsage;
  modelContextWindow?: number;
  timestamp: number;
}

type Runner = (cmd: string, args: string[], timeout?: number) => Promise<{ stdout: string; stderr: string; code: number }>;

async function readCodexSessionUsage(runner: Runner): Promise<CodexUsageData | null> {
  // Use a shell command to find and parse the most recent session file with rate_limits
  // Note: runner already wraps in bash -c, so we pass the script as a single argument
  // Use sh -c to avoid double-wrapping issues with the WSL runner
  const script = 'find ~/.codex/sessions -name "*.jsonl" -mtime -7 2>/dev/null | sort -r | head -10 | while read f; do grep -h "rate_limits" "$f" 2>/dev/null | tail -1; done | head -1';
  
  const { stdout, code } = await runner("sh", ["-c", script]);
  
  if (code !== 0 || !stdout.trim()) {
    return null;
  }
  
  try {
    const event = JSON.parse(stdout.trim());
    if (event.payload?.rate_limits) {
      return {
        rateLimits: event.payload.rate_limits,
        tokenUsage: event.payload.info?.total_token_usage,
        modelContextWindow: event.payload.info?.model_context_window,
        timestamp: event.timestamp || Date.now()
      };
    }
  } catch {
    return null;
  }
  
  return null;
}

function buildCodexSnapshot(
  data: CodexUsageData,
  accountLabel: string | undefined,
  source: ProviderConfig["source"]
): ProviderQuotaSnapshot {
  const windows: QuotaWindow[] = [];
  const resetHints: string[] = [];
  const rl = data.rateLimits;

  // Primary rate limit (typically 5-hour session window)
  if (rl.primary) {
    const windowMinutes = rl.primary.window_minutes;
    const windowLabel = windowMinutes === 300 ? "5h" : 
                       windowMinutes === 60 ? "1h" : 
                       `${windowMinutes}m`;
    
    windows.push({
      type: "session",
      used: rl.primary.used_percent,
      limit: 100,
      remaining: 100 - rl.primary.used_percent,
      resetAt: rl.primary.resets_at ? new Date(rl.primary.resets_at * 1000).toISOString() : null,
      unit: "unknown" // Percentage-based
    });
    
    resetHints.push(`Session (${windowLabel}): ${rl.primary.used_percent}%`);
  }

  // Secondary rate limit (typically weekly)
  if (rl.secondary) {
    const windowMinutes = rl.secondary.window_minutes;
    const windowLabel = windowMinutes === 10080 ? "weekly" : 
                       windowMinutes === 1440 ? "daily" : 
                       `${Math.round(windowMinutes / 60)}h`;
    
    windows.push({
      type: windowMinutes === 10080 ? "weekly" : windowMinutes === 1440 ? "daily" : "custom",
      used: rl.secondary.used_percent,
      limit: 100,
      remaining: 100 - rl.secondary.used_percent,
      resetAt: rl.secondary.resets_at ? new Date(rl.secondary.resets_at * 1000).toISOString() : null,
      unit: "unknown"
    });
    
    const resetTime = rl.secondary.resets_at 
      ? formatRelativeTime(new Date(rl.secondary.resets_at * 1000))
      : "";
    resetHints.push(`Weekly: ${rl.secondary.used_percent}%${resetTime ? ` (resets ${resetTime})` : ""}`);
  }

  // Credits info
  if (rl.credits) {
    if (rl.credits.unlimited) {
      resetHints.push("Unlimited credits");
    } else if (rl.credits.balance !== null) {
      resetHints.push(`Credits: ${rl.credits.balance}`);
    }
  }

  // Token usage summary
  if (data.tokenUsage) {
    const tu = data.tokenUsage;
    resetHints.push(`Tokens: ${formatTokens(tu.total_tokens)} (${formatTokens(tu.cached_input_tokens)} cached)`);
  }

  return {
    providerId: "codex",
    accountLabel,
    windows,
    history: [],
    status: "ok",
    resetHints,
    lastUpdated: new Date().toISOString(),
    source
  };
}

function formatTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toString();
}

function formatRelativeTime(date: Date): string {
  const now = new Date();
  const diffMs = date.getTime() - now.getTime();
  
  if (diffMs < 0) return "soon";
  
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffDays > 0) return `in ${diffDays}d`;
  if (diffHours > 0) return `in ${diffHours}h`;
  if (diffMins > 0) return `in ${diffMins}m`;
  return "soon";
}
