import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { launchVerificationServer, runControlOmb } from "../scripts/control-omb.ts";

it("holds saved profile and team notes until a fresh conversation", async () => {
  const fixture = await launchVerificationServer();
  const api = async (path: string, method = "GET", body?: unknown): Promise<any> => {
    const response = await fetch(fixture.info.url + path, { method, headers: { "content-type": "application/json" }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    const value = await response.json();
    expect(response.ok, JSON.stringify(value)).toBe(true);
    return value;
  };
  const control = async (...args: string[]): Promise<any> => runControlOmb([...args, "--url", fixture.info.url]);
  try {
    await api("/api/config", "PUT", { agentGuards: { freezeSessionMemory: true }, profile: { aboutMe: "Initial profile" } });
    const { bot } = await api("/api/bots", "POST", { name: "Snapshot probe", section: "Snapshot" });
    const added = await api("/api/team-memory?section=Snapshot", "POST", { kind: "decision", name: "Fixture colour", detail: "Initial colour", key: "fixture/colour" });
    const send = async (thread: string, message: string) => {
      await control("send", "--bot", bot.id, "--task", thread, "--text", message);
      expect((await control("wait", "--bot", bot.id, "--task", thread, "--timeout", "30")).status).toBe("settled");
      const dump = JSON.parse(readFileSync(fixture.fixtureDumpPath, "utf8")) as { systemPrompt: string; pid: number };
      return { system: dump.systemPrompt, pid: dump.pid };
    };
    const first = await send(bot.threadId, "First turn");
    expect(first.system).toContain("Initial profile");
    expect(first.system).toContain("Initial colour");
    await api("/api/config", "PUT", { profile: { aboutMe: "Updated profile" } });
    const entry = added.entries[0];
    await api(`/api/team-memory/${entry.id}?section=Snapshot`, "PATCH", { detail: "Updated colour", expectedRevision: entry.revision });
    const second = await send(bot.threadId, "Second turn");
    expect(second.pid).toBe(first.pid);
    expect(second.system).toContain("Initial profile");
    expect(second.system).toContain("Initial colour");
    const { task } = await api(`/api/bots/${bot.id}/tasks`, "POST", { title: "New conversation" });
    const next = await send(task.threadId, "New conversation turn");
    expect(next.system).toContain("Updated profile");
    expect(next.system).toContain("Updated colour");
    await api(`/api/bots/${bot.id}/start-fresh`, "POST", { threadId: bot.threadId });
    const reset = await send(bot.threadId, "Fresh turn");
    expect(reset.system).toContain("Updated profile");
    expect(reset.system).toContain("Updated colour");
  } finally { await fixture.close(); }
}, 120_000);
