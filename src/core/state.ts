import { EventEmitter } from "events";
import { ProviderQuotaSnapshot } from "../model/quota";
import { ProviderId } from "../config/defaults";

export class AppState extends EventEmitter {
  private snapshots: Map<ProviderId, ProviderQuotaSnapshot> = new Map();

  setSnapshot(id: ProviderId, snapshot: ProviderQuotaSnapshot): void {
    this.snapshots.set(id, snapshot);
    this.emit("snapshot", this.getAll());
  }

  getSnapshot(id: ProviderId): ProviderQuotaSnapshot | undefined {
    return this.snapshots.get(id);
  }

  getAll(): ProviderQuotaSnapshot[] {
    return Array.from(this.snapshots.values());
  }
}