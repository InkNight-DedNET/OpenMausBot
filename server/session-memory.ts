export interface SessionMemory {
  profile: string;
  team: string;
}

export class SessionMemorySnapshots {
  private readonly threads = new Map<string, Map<string, SessionMemory>>();

  read(threadId: string, botId: string, enabled: boolean, read: () => SessionMemory): SessionMemory {
    if (!enabled) {
      this.forget(threadId, botId);
      return read();
    }
    let bots = this.threads.get(threadId);
    if (!bots) { bots = new Map(); this.threads.set(threadId, bots); }
    let snapshot = bots.get(botId);
    if (!snapshot) { snapshot = read(); bots.set(botId, snapshot); }
    return snapshot;
  }

  forget(threadId: string, botId?: string): void {
    if (botId === undefined) { this.threads.delete(threadId); return; }
    const bots = this.threads.get(threadId);
    bots?.delete(botId);
    if (bots?.size === 0) this.threads.delete(threadId);
  }

  clear(): void {
    this.threads.clear();
  }
}
