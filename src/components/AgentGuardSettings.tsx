import { useEffect, useState } from "react";
import { api, type ConfigStatus } from "@/state/store";
import { useStoreDispatch, useStoreSelector } from "@/state/store-select";
import { SettingRow, SettingsRows, Switch } from "./SettingsPrimitives";

type Field = "toolFailSteerLimit" | "toolFailStopLimit" | "maxToolsPerTurn" | "acpReAnchorTurns";
const FIELDS: Array<{ key: Field; label: string; help: string; fallback: number }> = [
  { key: "toolFailSteerLimit", label: "连续失败提醒", help: "连续失败达到此次数时提醒模型；0 关闭。", fallback: 3 },
  { key: "toolFailStopLimit", label: "连续失败停止", help: "连续失败达到此次数时停止回合；0 关闭。", fallback: 6 },
  { key: "maxToolsPerTurn", label: "每回合工具调用上限", help: "超过上限时停止回合；0 不限。", fallback: 0 },
  { key: "acpReAnchorTurns", label: "ACP 上下文重锚间隔", help: "多少轮后重新发送上下文；0 关闭。", fallback: 16 },
];

function GuardInput({ field, value, overridden, save }: { field: typeof FIELDS[number]; value: number; overridden: boolean; save: (key: Field, value: number) => Promise<void> }) {
  const [draft, setDraft] = useState(String(value));
  const [error, setError] = useState("");
  useEffect(() => setDraft(String(value)), [value]);
  const commit = async () => {
    if (!/^\d+$/.test(draft) || !Number.isSafeInteger(Number(draft))) { setError("请输入非负整数。"); return; }
    const next = Number(draft);
    if (next === value) { setError(""); return; }
    try { await save(field.key, next); setError(""); }
    catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); }
  };
  return <SettingRow title={field.label} subtitle={`${field.help}${overridden ? " 当前由环境变量覆盖。" : ""}`} message={error || undefined}>
    <input type="number" min={0} step={1} aria-label={field.label} value={draft} onChange={(event) => setDraft(event.target.value)} onBlur={() => void commit()} className="w-24 rounded border border-hairline bg-transparent px-2 py-1 text-ink" />
  </SettingRow>;
}

export function AgentGuardSettings() {
  const config = useStoreSelector((state) => state.config);
  const dispatch = useStoreDispatch();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [freezeError, setFreezeError] = useState("");
  if (config?.agentGuards === undefined) return null;
  const save = async (key: Field | "freezeSessionMemory", value: number | boolean) => {
    const updated = await api<ConfigStatus>("/api/config", { method: "PUT", body: JSON.stringify({ agentGuards: { [key]: value } }) });
    dispatch({ type: "configStatus", config: updated });
  };
  const toggle = async () => {
    setSaving(true); setError("");
    try {
      const updated = await api<ConfigStatus>("/api/config", { method: "PUT", body: JSON.stringify({ agentGuards: { mcpLazySummary: !config.agentGuards!.mcpLazySummary } }) });
      dispatch({ type: "configStatus", config: updated });
    } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); }
    finally { setSaving(false); }
  };
  const frozen = config.agentGuards.freezeSessionMemory;
  const overridden = config.agentGuards.envOverrides?.freezeSessionMemory === true;
  return <SettingsRows>{FIELDS.map((field) => <GuardInput key={field.key} field={field} value={config?.agentGuards?.[field.key] ?? field.fallback} overridden={config?.agentGuards?.envOverrides[field.key] === true} save={save} />)}
    {config.agentGuards.mcpLazySummary !== undefined && <SettingRow title="MCP 工具按需加载" subtitle={config.agentGuards.envOverrides.mcpLazySummary ? "当前由环境变量覆盖。" : "通过搜索目录按需加载外部工具。"} message={error || undefined}>
      <Switch checked={config.agentGuards.mcpLazySummary} disabled={saving} aria-label="MCP 工具按需加载" onClick={() => void toggle()} />
    </SettingRow>}
    {frozen !== undefined && <SettingRow title="冻结会话记忆" subtitle={overridden ? "当前由环境变量覆盖。" : "在会话中保持用户资料和团队记忆不变。"} message={freezeError || undefined}>
      <Switch aria-label="冻结会话记忆" checked={frozen} disabled={overridden} onClick={() => void save("freezeSessionMemory", !frozen).then(() => setFreezeError(""), (cause: unknown) => setFreezeError(cause instanceof Error ? cause.message : String(cause)))} />
    </SettingRow>}
  </SettingsRows>;
}
