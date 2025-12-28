import { ProviderId, Settings } from "../config/defaults";
import { ProviderQuotaSnapshot } from "../model/quota";
import { AppState } from "./state";
import { ProviderPoller } from "../providers/types";

interface PollContext {
  attempts: number;
  timer?: NodeJS.Timeout;
}

export class Scheduler {
  private contexts = new Map<ProviderId, PollContext>();
  private stopped = false;

  constructor(
    private settings: Settings,
    private providers: ProviderPoller[],
    private state: AppState
  ) {}

  start(): void {
    this.stopped = false;
    for (const provider of this.providers) {
      const cfg = this.settings.providers[provider.id];
      if (!cfg?.enabled) continue;
      this.contexts.set(provider.id, { attempts: 0 });
      this.schedule(provider.id, 0);
    }
  }

  stop(): void {
    this.stopped = true;
    for (const ctx of this.contexts.values()) {
      if (ctx.timer) clearTimeout(ctx.timer);
    }
    this.contexts.clear();
  }

  private schedule(id: ProviderId, delayMs: number): void {
    const ctx = this.contexts.get(id);
    if (!ctx) return;
    ctx.timer = setTimeout(() => void this.runOnce(id), delayMs);
  }

  private async runOnce(id: ProviderId): Promise<void> {
    if (this.stopped) return;
    const provider = this.providers.find((p) => p.id === id);
    const cfg = this.settings.providers[id];
    if (!provider || !cfg?.enabled) return;

    let snapshot: ProviderQuotaSnapshot | null = null;
    try {
      snapshot = await provider.poll(cfg);
      this.state.setSnapshot(id, snapshot);
    } catch (err) {
      snapshot = {
        providerId: id,
        windows: [],
        history: [],
        status: "error",
        statusMessage: err instanceof Error ? err.message : "poll failed",
        lastUpdated: new Date().toISOString(),
        source: cfg.source
      } as ProviderQuotaSnapshot;
      this.state.setSnapshot(id, snapshot);
    }

    const ctx = this.contexts.get(id);
    if (!ctx) return;
    const isError = snapshot.status !== "ok";
    ctx.attempts = isError ? Math.min(ctx.attempts + 1, 4) : 0;

    const baseMs = this.settings.refreshIntervalMinutes * 60_000;
    const backoffMs = baseMs * Math.pow(2, ctx.attempts);
    const jitter = 0.9 + Math.random() * 0.2;
    this.schedule(id, Math.round(backoffMs * jitter));
  }
}