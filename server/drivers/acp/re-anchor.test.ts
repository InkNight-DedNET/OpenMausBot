import { describe, expect, it, vi } from "vitest";
import { acpPromptReAnchorTurns, acpSessionReplacementReason } from "./core.ts";

describe("ACP re-anchor interval", () => {
  it("accepts nonnegative integer overrides and falls back for invalid values", () => {
    for (const value of ["", "-1", "1.5", "abc", "Infinity", "9007199254740992", " 4"]) {
      expect(acpPromptReAnchorTurns(value)).toBe(16);
    }
    expect(acpPromptReAnchorTurns("0")).toBe(0);
    expect(acpPromptReAnchorTurns("5")).toBe(5);
    expect(acpPromptReAnchorTurns("bad", 27)).toBe(27);
    expect(acpPromptReAnchorTurns("0", 27)).toBe(0);
  });

  it("uses the environment when no argument is supplied", () => {
    vi.stubEnv("OMB_ACP_RE_ANCHOR_TURNS", "7");
    try { expect(acpPromptReAnchorTurns()).toBe(7); }
    finally { vi.unstubAllEnvs(); }
  });
});

describe("ACP session replacement diagnostics", () => {
  it("reports the reason without including session data", () => {
    expect(acpSessionReplacementReason(false, true, false)).toBe("contract_changed");
    expect(acpSessionReplacementReason(false, false, true)).toBe("stderr_failure");
    expect(acpSessionReplacementReason(false, false, false)).toBe("session_key_changed");
    expect(acpSessionReplacementReason(true, false, false)).toBe("session_closing");
  });
});
