import { describe, expect, it } from "vitest";
import { ToolLoopBreaker } from "./tool-loop-breaker.ts";

describe("tool loop breaker", () => {
  it("uses saved limits with valid environment values taking precedence", () => {
    const saved = { toolFailSteerLimit: 2, toolFailStopLimit: 0 };
    const fromSaved = new ToolLoopBreaker({}, saved);
    fromSaved.start("1", "read"); fromSaved.end("1", false);
    fromSaved.start("2", "read"); expect(fromSaved.end("2", false)?.action).toBe("steer");
    const fromEnv = new ToolLoopBreaker({ OMB_TOOL_FAIL_STREAK_LIMIT: "1" }, saved);
    fromEnv.start("1", "read"); expect(fromEnv.end("1", false)?.action).toBe("steer");
  });
  it("steers once at three, stops at six, and resets after success", () => {
    const breaker = new ToolLoopBreaker({});
    const run = (id: string, ok = false) => { breaker.start(id, "read"); return breaker.end(id, ok); };
    expect(run("1")).toBeUndefined(); expect(run("2")).toBeUndefined();
    expect(run("3")).toMatchObject({ action: "steer", reason: expect.stringContaining("read failed 3") });
    expect(run("4")).toBeUndefined(); expect(run("ok", true)).toBeUndefined();
    expect(run("5")).toBeUndefined(); expect(run("6")).toBeUndefined();
    expect(run("7")).toMatchObject({ action: "steer" });
    expect(run("8")).toBeUndefined(); expect(run("9")).toBeUndefined();
    expect(run("10")).toMatchObject({ action: "stop", reason: expect.stringContaining("read failed 6") });
  });
  it("allows disabling either stage and enforces the separate tool cap", () => {
    const breaker = new ToolLoopBreaker({ OMB_TOOL_FAIL_STREAK_LIMIT: "0", OMB_TOOL_FAIL_STOP_LIMIT: "0", OMB_MAX_TOOLS_PER_TURN: "7" });
    for (let i = 0; i < 7; i++) { breaker.start(String(i), "read"); expect(breaker.end(String(i), false)).toBeUndefined(); }
    expect(breaker.start("8", "read")).toMatchObject({ action: "stop", reason: expect.stringContaining("limit exceeded") });
  });
  it("restarts the streak when the tool changes and deduplicates ids", () => {
    const breaker = new ToolLoopBreaker({ OMB_TOOL_FAIL_STREAK_LIMIT: "2", OMB_TOOL_FAIL_STOP_LIMIT: "0", OMB_MAX_TOOLS_PER_TURN: "3" });
    breaker.start("1", "read"); breaker.start("1", "read"); breaker.end("1", false);
    breaker.start("2", "write"); expect(breaker.end("2", false)).toBeUndefined();
    breaker.start("3", "write"); expect(breaker.end("3", false)).toMatchObject({ action: "steer" });
  });
  it("uses the hard stop first when its threshold is lower", () => {
    const breaker = new ToolLoopBreaker({ OMB_TOOL_FAIL_STREAK_LIMIT: "3", OMB_TOOL_FAIL_STOP_LIMIT: "2" });
    breaker.start("1", "read"); breaker.end("1", false);
    breaker.start("2", "read"); expect(breaker.end("2", false)).toMatchObject({ action: "stop" });
  });
  it("lets either failure stage be disabled independently", () => {
    for (const [env, expected] of [
      [{ OMB_TOOL_FAIL_STREAK_LIMIT: "0" }, ["stop"]],
      [{ OMB_TOOL_FAIL_STOP_LIMIT: "0" }, ["steer"]],
    ] as const) {
      const breaker = new ToolLoopBreaker(env);
      const actions = [];
      for (let i = 0; i < 7; i++) {
        breaker.start(String(i), "read");
        const result = breaker.end(String(i), false);
        if (result) actions.push(result.action);
      }
      expect(actions).toEqual(expected);
    }
  });
});
