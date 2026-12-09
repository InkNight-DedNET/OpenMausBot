// @vitest-environment happy-dom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";

const fixture = vi.hoisted(() => ({ api: vi.fn(), dispatch: vi.fn(), config: {} as Record<string, unknown> | null }));
vi.mock("@/state/store", () => ({ api: fixture.api }));
vi.mock("@/state/store-select", () => ({
  useStoreDispatch: () => fixture.dispatch,
  useStoreSelector: (select: (state: unknown) => unknown) => select({ config: fixture.config }),
}));
const { AgentGuardSettings } = await import("./AgentGuardSettings");
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

it("shows the override and saves a changed limit", async () => {
  fixture.config = { agentGuards: { toolFailSteerLimit: 3, envOverrides: { toolFailSteerLimit: true } } };
  const host = document.createElement("div"); document.body.append(host);
  const root = createRoot(host);
  fixture.api.mockResolvedValue({ agentGuards: { toolFailSteerLimit: 4 } });
  try {
    await act(async () => root.render(createElement(AgentGuardSettings)));
    expect(host.querySelectorAll('input[type="number"]')).toHaveLength(4);
    expect(host.querySelector('[role="switch"]')).toBeNull();
    expect(host.textContent).toContain("当前由环境变量覆盖");
    const input = host.querySelector<HTMLInputElement>('[aria-label="连续失败提醒"]')!;
    await act(async () => { const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!; setter.call(input, "4"); input.dispatchEvent(new Event("input", { bubbles: true })); });
    await act(async () => { input.dispatchEvent(new FocusEvent("focusout", { bubbles: true })); });
    expect(fixture.api).toHaveBeenCalledWith("/api/config", { method: "PUT", body: JSON.stringify({ agentGuards: { toolFailSteerLimit: 4 } }) });
  } finally { act(() => root.unmount()); host.remove(); }
});

it("shows and saves the memory switch only when supported", async () => {
  fixture.config = { agentGuards: { freezeSessionMemory: false, envOverrides: {} } };
  fixture.api.mockResolvedValue({ agentGuards: { freezeSessionMemory: true, envOverrides: {} } });
  const host = document.createElement("div"); document.body.append(host);
  const root = createRoot(host);
  try {
    await act(async () => root.render(createElement(AgentGuardSettings)));
    const toggle = host.querySelector<HTMLButtonElement>('[role="switch"]')!;
    expect(toggle.getAttribute("aria-checked")).toBe("false");
    await act(async () => toggle.click());
    expect(fixture.api).toHaveBeenCalledWith("/api/config", { method: "PUT", body: JSON.stringify({ agentGuards: { freezeSessionMemory: true } }) });
    fixture.config = { agentGuards: { freezeSessionMemory: true, envOverrides: { freezeSessionMemory: true } } };
    await act(async () => root.render(createElement(AgentGuardSettings)));
    expect(host.querySelector<HTMLButtonElement>('[role="switch"]')?.disabled).toBe(true);
  } finally { act(() => root.unmount()); host.remove(); }
});

it("hides settings when the server does not provide agent guards", async () => {
  const host = document.createElement("div");
  const root = createRoot(host);
  try {
    for (const config of [null, {}]) {
      fixture.config = config;
      await act(async () => root.render(createElement(AgentGuardSettings)));
      expect(host.childElementCount).toBe(0);
    }
  } finally { act(() => root.unmount()); }
});

it("shows and saves the MCP switch only when supported", async () => {
  const host = document.createElement("div"); document.body.append(host);
  const root = createRoot(host);
  try {
    fixture.config = { agentGuards: { envOverrides: {} } };
    await act(async () => root.render(createElement(AgentGuardSettings)));
    expect(host.querySelector('[aria-label="MCP 工具按需加载"]')).toBeNull();
    fixture.config = { agentGuards: { mcpLazySummary: false, envOverrides: {} } };
    fixture.api.mockResolvedValue({ agentGuards: { mcpLazySummary: true, envOverrides: {} } });
    await act(async () => root.render(createElement(AgentGuardSettings)));
    const button = host.querySelector<HTMLButtonElement>('[aria-label="MCP 工具按需加载"]')!;
    expect(button).not.toBeNull();
    await act(async () => button.click());
    expect(fixture.api).toHaveBeenCalledWith("/api/config", { method: "PUT", body: JSON.stringify({ agentGuards: { mcpLazySummary: true } }) });
  } finally { act(() => root.unmount()); host.remove(); }
});
