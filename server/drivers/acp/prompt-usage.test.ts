import { describe, expect, it } from "vitest";
import { promptTokenUsage } from "./prompt-usage.ts";

describe("ACP prompt token usage", () => {
  it("distinguishes an explicit zero from absent or invalid cache usage", () => {
    expect(promptTokenUsage({ usage: { inputTokens: 100, outputTokens: 5, cachedReadTokens: 0 } }))
      .toEqual({ input: 100, output: 5, cachedInput: 0 });
    for (const cachedReadTokens of [undefined, -1, "0", NaN]) {
      expect(promptTokenUsage({ usage: { inputTokens: 100, outputTokens: 5, cachedReadTokens } }))
        .toEqual({ input: 100, output: 5 });
    }
  });
});
