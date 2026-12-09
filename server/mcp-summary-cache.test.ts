import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import { mcpToolsHash, readMcpServerSummary, refreshMcpServerSummary } from "./mcp-summary-cache.ts";

const dirs: string[] = [];
afterEach(() => { for (const dir of dirs.splice(0)) rmSync(dir, { recursive: true, force: true }); });
function path() { const dir = mkdtempSync(join(tmpdir(), "omb-summary-")); dirs.push(dir); return join(dir, "mcp-summary-cache.json"); }

it("canonicalizes schema and tool order", () => {
  expect(mcpToolsHash([{ name: "a", inputSchema: { z: 1, a: 2 } }, { name: "b" }])).toBe(mcpToolsHash([{ name: "b" }, { name: "a", inputSchema: { a: 2, z: 1 } }]));
});

it("uses a fallback on misses and safely reads damaged files without writing", () => {
  const file = path(); writeFileSync(file, "bad");
  expect(readMcpServerSummary("notes", [{ name: "read" }], file)).toBe("notes (1 tools): read");
  expect(readFileSync(file, "utf8")).toBe("bad");
});

it("writes atomically, deduplicates and skips cached hashes", async () => {
  const file = path(); const tools = [{ name: "read" }];
  let finish!: (value: string) => void;
  const generateText = vi.fn(() => new Promise<string>((resolve) => { finish = resolve; }));
  const options = { cachePath: file, helper: () => ({ driverKind: "openai", generateText }) };
  refreshMcpServerSummary("notes", tools, options);
  refreshMcpServerSummary("notes", tools, options);
  expect(readMcpServerSummary("notes", tools, file)).toBe("notes (1 tools): read");
  await vi.waitFor(() => expect(generateText).toHaveBeenCalledTimes(1));
  finish("Read notes");
  await vi.waitFor(() => expect(readMcpServerSummary("notes", tools, file)).toBe("Read notes"));
  refreshMcpServerSummary("notes", tools, options);
  expect(generateText).toHaveBeenCalledTimes(1);
  expect(readdirSync(join(file, ".."))).toEqual(["mcp-summary-cache.json"]);
});

it("keeps the fallback when the helper is antigravity or fails", async () => {
  const file = path(); const generateText = vi.fn().mockRejectedValue(new Error("failed"));
  refreshMcpServerSummary("a", [{ name: "x" }], { cachePath: file, helper: () => ({ driverKind: "antigravityAgent", generateText }) });
  await Promise.resolve(); expect(generateText).not.toHaveBeenCalled();
  refreshMcpServerSummary("b", [{ name: "x" }], { cachePath: file, helper: () => ({ driverKind: "openai", generateText }) });
  await vi.waitFor(() => expect(generateText).toHaveBeenCalledTimes(1));
  expect(readMcpServerSummary("b", [{ name: "x" }], file)).toBe("b (1 tools): x");
});
