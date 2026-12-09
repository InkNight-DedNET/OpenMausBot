import { expect, it } from "vitest";
import { agentGuardsSchema, mcpLazySummaryEnabled } from "./agent-guards.ts";

it("validates MCP lazy mode and gives 1/0 environment values priority", () => {
  expect(agentGuardsSchema.parse({ mcpLazySummary: true }).mcpLazySummary).toBe(true);
  expect(agentGuardsSchema.safeParse({ mcpLazySummary: 1 }).success).toBe(false);
  expect(mcpLazySummaryEnabled(undefined, {})).toBe(false);
  expect(mcpLazySummaryEnabled(true, { OMB_MCP_LAZY_SUMMARY: "0" })).toBe(false);
  expect(mcpLazySummaryEnabled(false, { OMB_MCP_LAZY_SUMMARY: "1" })).toBe(true);
});
