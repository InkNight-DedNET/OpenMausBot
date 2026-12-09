import { useState } from "react";
import { api, type ConfigStatus } from "@/state/store";
import { sameFields, useStoreDispatch, useStoreSelector } from "@/state/store-select";
import { SettingRow, SettingsRows } from "./SettingsPrimitives";
import { Select } from "./Select";

export function HelperModelSettings() {
  const { config, instances } = useStoreSelector((state) => ({ config: state.config, instances: state.instances }), sameFields);
  const dispatch = useStoreDispatch();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const helper = config?.helper;
  if (helper === undefined) return null;
  const engines = instances.filter((instance) => instance.snapshot.state === "available" && !instance.policy);
  const engine = engines.find((instance) => instance.instanceId === helper?.instanceId);
  const save = async (next: { instanceId?: string; model?: string }) => {
    setSaving(true); setError("");
    try {
      const updated = await api<ConfigStatus>("/api/config", { method: "PUT", body: JSON.stringify({ helper: next }) });
      dispatch({ type: "configStatus", config: updated });
    } catch (cause) { setError(cause instanceof Error ? cause.message : String(cause)); }
    finally { setSaving(false); }
  };
  return <SettingsRows selectWidth={200}>
    <SettingRow title="Helper provider" subtitle={helper?.envOverride ? "当前由环境变量覆盖 (OMB_HELPER_INSTANCE)" : undefined} message={error || undefined}>
      <Select aria-label="Helper provider" value={helper?.instanceId ?? ""} disabled={saving || !config} onChange={(event) => void save(event.target.value ? { instanceId: event.target.value } : {})}>
        <option value="">未设置</option>
        {helper?.instanceId && !engine && <option value={helper.instanceId}>{helper.instanceId}</option>}
        {engines.map((instance) => <option key={instance.instanceId} value={instance.instanceId}>{instance.displayName}</option>)}
      </Select>
    </SettingRow>
    {helper?.instanceId && <SettingRow title="Helper model">
      <Select aria-label="Helper model" value={helper.model ?? ""} disabled={saving || !engine} onChange={(event) => void save({ instanceId: helper.instanceId, ...(event.target.value ? { model: event.target.value } : {}) })}>
        <option value="">自动</option>
        {helper.model && !engine?.models.options.some((model) => model.id === helper.model) && <option value={helper.model}>{helper.model}</option>}
        {engine?.models.options.filter((model) => !model.orgBlocked && !model.needsCliUpdate).map((model) => <option key={model.id} value={model.id}>{model.label}</option>)}
      </Select>
    </SettingRow>}
  </SettingsRows>;
}
