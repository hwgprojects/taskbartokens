import { ProviderConfig } from "../config/defaults";
import { ProviderQuotaSnapshot, QuotaWindow } from "../model/quota";
import { runNative } from "../runners/native";
import { runWsl } from "../runners/wsl";

export async function pollCopilot(config: ProviderConfig): Promise<ProviderQuotaSnapshot> {
  const runner = config.preferWsl ? runWsl : runNative;
  
  // First check if gh CLI is available and authenticated
  const authCheck = await runner("gh", ["auth", "status"]);
  
  if (authCheck.code !== 0) {
    const msg = authCheck.stderr || authCheck.stdout || "gh auth failed";
    const notFound = /not found|command not found|no such file/i.test(msg);
    const notAuth = /not logged|not authenticated|login/i.test(msg);
    
    return {
      providerId: "copilot",
      windows: [],
      history: [],
      status: notFound ? "offline" : notAuth ? "auth_required" : "error",
      statusMessage: notFound ? "GitHub CLI (gh) not found" : msg.slice(0, 200),
      lastUpdated: new Date().toISOString(),
      source: config.source
    };
  }

  // Try to get Copilot usage via the API
  // For individual users, we check the billing/settings endpoint
  const usageResult = await runner("gh", [
    "api",
    "/user/copilot_billing/seats",
    "--jq", "."
  ]);

  // If that fails (likely for individual users), try alternative approach
  if (usageResult.code !== 0) {
    // Try getting user info to at least confirm Copilot access
    const userResult = await runner("gh", ["api", "/user"]);
    
    if (userResult.code !== 0) {
      return {
        providerId: "copilot",
        windows: [],
        history: [],
        status: "error",
        statusMessage: "Failed to query GitHub API",
        lastUpdated: new Date().toISOString(),
        source: config.source
      };
    }

    // Parse user info for account label
    const userInfo = tryParseJson<GitHubUser>(userResult.stdout);
    
    // For individual users without org access, we can't get precise usage
    // Return a basic status indicating Copilot is available
    return {
      providerId: "copilot",
      accountLabel: userInfo?.login,
      windows: [],
      history: [],
      status: "ok",
      statusMessage: "Premium request usage requires org/enterprise API access",
      resetHints: getCopilotPlanHints(),
      lastUpdated: new Date().toISOString(),
      source: config.source
    };
  }

  // Parse the billing/seats response
  return parseCopilotBilling(usageResult.stdout, config.source);
}

interface GitHubUser {
  login?: string;
  name?: string;
  plan?: {
    name?: string;
  };
}

interface CopilotBillingResponse {
  seats?: CopilotSeat[];
  total_seats?: number;
}

interface CopilotSeat {
  assignee?: {
    login?: string;
  };
  created_at?: string;
  pending_cancellation_date?: string | null;
  last_activity_at?: string;
  last_activity_editor?: string;
}

interface CopilotMetricsResponse {
  total_active_users?: number;
  total_engaged_users?: number;
  copilot_ide_code_completions?: {
    total_engaged_users?: number;
    languages?: Array<{
      name: string;
      total_engaged_users?: number;
    }>;
  };
  copilot_ide_chat?: {
    total_engaged_users?: number;
    editors?: Array<{
      name: string;
      total_engaged_users?: number;
    }>;
  };
  copilot_dotcom_chat?: {
    total_engaged_users?: number;
  };
  copilot_dotcom_pull_requests?: {
    total_engaged_users?: number;
  };
}

function parseCopilotBilling(raw: string, source: ProviderConfig["source"]): ProviderQuotaSnapshot {
  const data = tryParseJson<CopilotBillingResponse>(raw);
  const windows: QuotaWindow[] = [];
  const resetHints: string[] = [];

  if (data?.seats && data.seats.length > 0) {
    // We have seat information
    const seat = data.seats[0];
    
    if (seat.assignee?.login) {
      resetHints.push(`User: ${seat.assignee.login}`);
    }
    
    if (seat.last_activity_at) {
      const lastActive = new Date(seat.last_activity_at);
      resetHints.push(`Last active: ${formatRelativeTime(lastActive)}`);
    }
    
    if (seat.last_activity_editor) {
      resetHints.push(`Editor: ${seat.last_activity_editor}`);
    }
  }

  if (data?.total_seats) {
    resetHints.push(`${data.total_seats} seat(s) assigned`);
  }

  // Add plan info hints
  resetHints.push(...getCopilotPlanHints());

  return {
    providerId: "copilot",
    windows,
    history: [],
    status: "ok",
    resetHints: resetHints.length > 0 ? resetHints : undefined,
    lastUpdated: new Date().toISOString(),
    source
  };
}

function getCopilotPlanHints(): string[] {
  // Premium request limits by plan (as of 2025)
  return [
    "Free: 50/mo | Pro: 300/mo | Pro+: 1500/mo"
  ];
}

function tryParseJson<T>(str: string): T | null {
  try {
    return JSON.parse(str.trim()) as T;
  } catch {
    return null;
  }
}

function formatRelativeTime(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHours / 24);

  if (diffMins < 1) return "just now";
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}
