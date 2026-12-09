import { describe, expect, it } from "vitest";
import { ToolLoopBreaker } from "./tool-loop-breaker.ts";

describe("tool loop breaker", () => {
  it("stops consecutive failures of one tool and resets after success", () => {
    const breaker = new ToolLoopBreaker({});
    for (let i = 0; i < 2; i++) { breaker.start(String(i), "read"); expect(breaker.end(String(i), false)).toBeUndefined(); }
    breaker.start("ok", "read"); breaker.end("ok", true);
    for (let i = 0; i < 2; i++) { breaker.start(`a${i}`, "read"); expect(breaker.end(`a${i}`, false)).toBeUndefined(); }
    breaker.start("last", "read"); expect(breaker.end("last", false)).toContain("read failed 3");
  });
  it("allows disabling failure checks and limits calls only when configured", () => {
    const breaker = new ToolLoopBreaker({ OMB_TOOL_FAIL_STREAK_LIMIT: "0", OMB_MAX_TOOLS_PER_TURN: "4" });
    for (let i = 0; i < 4; i++) { breaker.start(String(i), "read"); expect(breaker.end(String(i), false)).toBeUndefined(); }
    expect(breaker.start("5", "read")).toContain("limit exceeded");
  });
  it("starts a fresh streak for a different tool and counts each active id once", () => {
    const breaker = new ToolLoopBreaker({ OMB_TOOL_FAIL_STREAK_LIMIT: "2", OMB_MAX_TOOLS_PER_TURN: "3" });
    breaker.start("1", "read"); breaker.start("1", "read"); breaker.end("1", false);
    breaker.start("2", "write"); expect(breaker.end("2", false)).toBeUndefined();
    breaker.start("3", "write"); expect(breaker.end("3", false)).toContain("write failed 2");
  });
});
