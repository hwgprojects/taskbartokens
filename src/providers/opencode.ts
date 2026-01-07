import { ProviderConfig } from "../config/defaults";
import { ProviderQuotaSnapshot, QuotaWindow } from "../model/quota";
import { runNative } from "../runners/native";
import { runWsl } from "../runners/wsl";

export async function pollOpenCode(config: ProviderConfig): Promise<ProviderQuotaSnapshot> {
  const runner = config.preferWsl ? runWsl : runNative;
  
  // Get stats for the last 7 days - use longer timeout as this can be slow
  const { stdout, stderr, code } = await runner("opencode", ["stats", "--days", "7"], 30000);

  if (code !== 0) {
    const msg = stderr || stdout || "opencode stats failed";
    const isTimeout = code === -1 && !stderr && !stdout;
    console.log(`[opencode] Failed with code ${code}${isTimeout ? " (timeout)" : ""}, stderr: ${stderr.slice(0, 200)}, stdout: ${stdout.slice(0, 200)}`);
    const isAuth = /auth|login|sign.?in|unauthorized|api.?key/i.test(msg);
    const notFound = /not found|command not found|no such file/i.test(msg);
    
    return {
      providerId: "opencode",
      windows: [],
      history: [],
      status: notFound ? "offline" : isAuth ? "auth_required" : "error",
      statusMessage: isTimeout ? "timeout (stats took too long)" : msg.slice(0, 200),
      lastUpdated: new Date().toISOString(),
      source: config.source
    };
  }

  return parseOpenCodeStats(stdout, config.source);
}

interface OpenCodeStatsParsed {
  sessions?: number;
  messages?: number;
  days?: number;
  totalCost?: number;
  avgCostPerDay?: number;
  avgTokensPerSession?: number;
  inputTokens?: number;
  outputTokens?: number;
  cacheRead?: number;
  cacheWrite?: number;
}

function parseOpenCodeStats(raw: string, source: ProviderConfig["source"]): ProviderQuotaSnapshot {
  const parsed: OpenCodeStatsParsed = {};
  const lines = raw.split(/\r?\n/);

  for (const line of lines) {
    // Remove box-drawing characters and clean up
    const cleaned = line
      .replace(/[│├┤┌┐└┘─┬┴┼]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    
    if (!cleaned) continue;

    // Match "Label Value" patterns from table rows
    // Sessions 161
    if (/^Sessions\s+([\d,]+)$/i.test(cleaned)) {
      const match = cleaned.match(/^Sessions\s+([\d,]+)$/i);
      if (match) parsed.sessions = parseNum(match[1]);
    }
    
    // Messages 3,181
    if (/^Messages\s+([\d,]+)$/i.test(cleaned)) {
      const match = cleaned.match(/^Messages\s+([\d,]+)$/i);
      if (match) parsed.messages = parseNum(match[1]);
    }
    
    // Days 7
    if (/^Days\s+(\d+)$/i.test(cleaned)) {
      const match = cleaned.match(/^Days\s+(\d+)$/i);
      if (match) parsed.days = parseInt(match[1], 10);
    }
    
    // Total Cost $0.00 or $12.34
    if (/Total Cost/i.test(cleaned)) {
      const match = cleaned.match(/\$([\d,.]+)/);
      if (match) parsed.totalCost = parseFloat(match[1].replace(/,/g, ""));
    }
    
    // Avg Cost/Day $0.00
    if (/Avg Cost.*Day/i.test(cleaned)) {
      const match = cleaned.match(/\$([\d,.]+)/);
      if (match) parsed.avgCostPerDay = parseFloat(match[1].replace(/,/g, ""));
    }
    
    // Avg Tokens/Session 224.0K
    if (/Avg Tokens.*Session/i.test(cleaned)) {
      const match = cleaned.match(/([\d,.]+)([KMB])?$/i);
      if (match) parsed.avgTokensPerSession = parseNumWithSuffix(match[1], match[2]);
    }
    
    // Input 34.7M
    if (/^Input\s+([\d,.]+)([KMB])?$/i.test(cleaned)) {
      const match = cleaned.match(/^Input\s+([\d,.]+)([KMB])?$/i);
      if (match) parsed.inputTokens = parseNumWithSuffix(match[1], match[2]);
    }
    
    // Output 877.9K
    if (/^Output\s+([\d,.]+)([KMB])?$/i.test(cleaned)) {
      const match = cleaned.match(/^Output\s+([\d,.]+)([KMB])?$/i);
      if (match) parsed.outputTokens = parseNumWithSuffix(match[1], match[2]);
    }
    
    // Cache Read 204.0M
    if (/Cache Read/i.test(cleaned)) {
      const match = cleaned.match(/([\d,.]+)([KMB])?$/i);
      if (match) parsed.cacheRead = parseNumWithSuffix(match[1], match[2]);
    }
  }

  const windows: QuotaWindow[] = [];
  const resetHints: string[] = [];

  // Calculate total tokens (input + output)
  const totalTokens = (parsed.inputTokens ?? 0) + (parsed.outputTokens ?? 0);
  
  if (totalTokens > 0) {
    windows.push({
      type: "weekly",
      used: totalTokens,
      limit: null,
      remaining: null,
      resetAt: null,
      unit: "tokens"
    });
  }

  // Cost window
  if (parsed.totalCost !== undefined) {
    windows.push({
      type: "credits",
      used: parsed.totalCost,
      limit: null,
      remaining: null,
      resetAt: null,
      unit: "usd"
    });
  }

  // Build helpful hints
  if (parsed.sessions !== undefined) {
    resetHints.push(`${parsed.sessions} sessions`);
  }
  if (parsed.messages !== undefined) {
    resetHints.push(`${formatNumber(parsed.messages)} messages`);
  }
  if (parsed.totalCost !== undefined) {
    resetHints.push(`$${parsed.totalCost.toFixed(2)} (${parsed.days ?? 7}d)`);
  }
  if (parsed.inputTokens && parsed.outputTokens) {
    resetHints.push(`In: ${formatTokens(parsed.inputTokens)} / Out: ${formatTokens(parsed.outputTokens)}`);
  }
  if (parsed.cacheRead && parsed.cacheRead > 0) {
    resetHints.push(`Cache: ${formatTokens(parsed.cacheRead)} read`);
  }

  return {
    providerId: "opencode",
    windows,
    history: [],
    status: "ok",
    resetHints: resetHints.length > 0 ? resetHints : undefined,
    lastUpdated: new Date().toISOString(),
    source
  };
}

function parseNum(str: string): number {
  return parseInt(str.replace(/,/g, ""), 10);
}

function parseNumWithSuffix(num: string, suffix?: string): number {
  const base = parseFloat(num.replace(/,/g, ""));
  if (!suffix) return Math.round(base);
  
  switch (suffix.toUpperCase()) {
    case "K": return Math.round(base * 1_000);
    case "M": return Math.round(base * 1_000_000);
    case "B": return Math.round(base * 1_000_000_000);
    default: return Math.round(base);
  }
}

function formatNumber(n: number): string {
  return n.toLocaleString("en-US");
}

function formatTokens(n: number): string {
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1)}B`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return n.toString();
}
