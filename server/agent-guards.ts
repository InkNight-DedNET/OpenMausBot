import { z } from "zod";

const count = z.number().int().min(0).max(Number.MAX_SAFE_INTEGER);
export const agentGuardsSchema = z.object({
  toolFailSteerLimit: count.optional(),
  toolFailStopLimit: count.optional(),
  maxToolsPerTurn: count.optional(),
  acpReAnchorTurns: count.optional(),
  mcpLazySummary: z.boolean().optional(),
  freezeSessionMemory: z.boolean().optional(),
}).strict();
export type AgentGuards = z.infer<typeof agentGuardsSchema>;

export function mcpLazySummaryEnabled(saved?: boolean, env: NodeJS.ProcessEnv = process.env): boolean {
  return env.OMB_MCP_LAZY_SUMMARY === "1" ? true : env.OMB_MCP_LAZY_SUMMARY === "0" ? false : saved === true;
}

export function freezeSessionMemory(saved: boolean | undefined, env = process.env.OMB_FREEZE_SESSION_MEMORY): boolean {
  return env === "1" ? true : env === "0" ? false : saved ?? false;
}

export function guardEnvOverride(value: string | undefined): boolean {
  return value !== undefined && /^\d+$/.test(value) && Number.isSafeInteger(Number(value));
}

export function guardLimit(value: string | undefined, saved: number | undefined, fallback: number): number {
  if (guardEnvOverride(value)) return Number(value);
  return saved ?? fallback;
}
