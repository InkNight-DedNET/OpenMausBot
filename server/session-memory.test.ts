import { describe, expect, it } from "vitest";
import { freezeSessionMemory } from "./agent-guards.ts";
import { SessionMemorySnapshots } from "./session-memory.ts";
import { buildSystemPrompt } from "./system-prompt.ts";
import { liveSessionKey } from "./drivers/acp/session-system.ts";

describe("session memory snapshots", () => {
  it("holds each bot's stable memory until reset and reads current values for new sessions", () => {
    const snapshots = new SessionMemorySnapshots();
    let profile = "old profile", team = "old team";
    const prompt = (thread: string, bot: string, enabled = true) => {
      const memory = snapshots.read(thread, bot, enabled, () => ({ profile, team }));
      const stable = buildSystemPrompt("bot", "", [{ id: "user-profile", label: "profile", text: memory.profile }, { id: "team-memory", label: "team", text: memory.team }]).stable;
      return { stable, key: liveSessionKey("session", stable) };
    };
    const first = prompt("one", "bot");
    profile = "new profile"; team = "new team";
    expect(prompt("one", "bot")).toEqual(first);
    expect(prompt("two", "bot").stable).toContain("new profile");
    expect(prompt("one", "other").stable).toContain("new team");
    snapshots.forget("one", "bot");
    expect(prompt("one", "bot").stable).toContain("new team");
    profile = "latest";
    expect(prompt("one", "bot", false).stable).toContain("latest");
    expect(prompt("one", "bot").stable).toContain("latest");
    const unfrozen = prompt("unfrozen", "bot", false);
    profile = "changed again"; team = "changed team";
    const changed = prompt("unfrozen", "bot", false);
    expect(changed.stable).not.toBe(unfrozen.stable);
    expect(changed.key).not.toBe(unfrozen.key);
    snapshots.forget("one");
    team = "latest team";
    expect(prompt("one", "other").stable).toContain("latest team");
  });

  it("uses only 1 and 0 as environment overrides", () => {
    expect(freezeSessionMemory(undefined, "")).toBe(false);
    expect(freezeSessionMemory(false, "1")).toBe(true);
    expect(freezeSessionMemory(true, "0")).toBe(false);
    expect(freezeSessionMemory(true, "invalid")).toBe(true);
  });
});
