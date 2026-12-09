function limit(value: string | undefined, fallback: number): number {
  if (value === undefined || !/^\d+$/.test(value)) return fallback;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : fallback;
}

export type ToolLoopAction = { action: "steer" | "stop"; reason: string };

export class ToolLoopBreaker {
  private readonly failureLimit: number;
  private readonly stopLimit: number;
  private readonly maxTools: number;
  private readonly calls = new Map<string, string>();
  private readonly seen = new Set<string>();
  private count = 0;
  private lastFailure = "";
  private streak = 0;
  private stopped = false;
  private reminded = false;

  constructor(env: Record<string, string | undefined> = process.env) {
    this.failureLimit = limit(env.OMB_TOOL_FAIL_STREAK_LIMIT, 3);
    this.stopLimit = limit(env.OMB_TOOL_FAIL_STOP_LIMIT, 6);
    this.maxTools = limit(env.OMB_MAX_TOOLS_PER_TURN, 0);
  }

  start(id: string, name: string): ToolLoopAction | undefined {
    if (this.stopped || this.seen.has(id)) return;
    this.seen.add(id);
    this.calls.set(id, name);
    if (this.maxTools > 0 && ++this.count > this.maxTools) {
      this.stopped = true;
      return { action: "stop", reason: `Tool call limit exceeded (${this.maxTools} per turn).` };
    }
  }

  end(id: string, ok: boolean): ToolLoopAction | undefined {
    const name = this.calls.get(id);
    if (name === undefined || this.stopped) return;
    this.calls.delete(id);
    if (ok || !name) { this.lastFailure = ""; this.streak = 0; this.reminded = false; return; }
    if (name !== this.lastFailure) this.reminded = false;
    this.streak = name === this.lastFailure ? this.streak + 1 : 1;
    this.lastFailure = name;
    if (this.stopLimit > 0 && this.streak >= this.stopLimit) {
      this.stopped = true;
      return { action: "stop", reason: `Tool ${name} failed ${this.streak} consecutive times; stopping this turn.` };
    }
    if (this.failureLimit > 0 && this.streak >= this.failureLimit && !this.reminded) {
      this.reminded = true;
      return { action: "steer", reason: `Tool ${name} failed ${this.streak} consecutive times. Stop retrying blindly; inspect the error and arguments or try a different approach.` };
    }
  }
}
