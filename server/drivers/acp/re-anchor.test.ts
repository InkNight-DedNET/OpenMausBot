import { describe, expect, it, vi } from "vitest";
import { acpPromptReAnchorTurns } from "./core.ts";

describe("ACP re-anchor interval", () => {
  it("accepts nonnegative integer overrides and falls back for invalid values", () => {
    for (const value of ["", "-1", "1.5", "abc", "Infinity", "9007199254740992", " 4"]) {
      expect(acpPromptReAnchorTurns(value)).toBe(16);
    }
    expect(acpPromptReAnchorTurns("0")).toBe(0);
    expect(acpPromptReAnchorTurns("5")).toBe(5);
  });

  it("uses the environment when no argument is supplied", () => {
    vi.stubEnv("OMB_ACP_RE_ANCHOR_TURNS", "7");
    try { expect(acpPromptReAnchorTurns()).toBe(7); }
    finally { vi.unstubAllEnvs(); }
  });
});
