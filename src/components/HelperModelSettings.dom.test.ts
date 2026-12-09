// @vitest-environment happy-dom
import { act, createElement } from "react";
import { createRoot } from "react-dom/client";
import { expect, it, vi } from "vitest";

const fixture = vi.hoisted(() => ({ api: vi.fn(), dispatch: vi.fn(), config: {} as Record<string, unknown> | null }));
vi.mock("@/state/store", () => ({ api: fixture.api }));
vi.mock("@/state/store-select", () => ({
  useStoreDispatch: () => fixture.dispatch,
  useStoreSelector: (select: (state: unknown) => unknown) => select({ config: fixture.config, instances: [] }),
  sameFields: () => true,
}));
const { HelperModelSettings } = await import("./HelperModelSettings");
(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

it("hides settings when the server does not provide helper capability", async () => {
  const host = document.createElement("div");
  const root = createRoot(host);
  try {
    for (const config of [null, {}]) {
      fixture.config = config;
      await act(async () => root.render(createElement(HelperModelSettings)));
      expect(host.childElementCount).toBe(0);
    }
  } finally { act(() => root.unmount()); }
});

it("renders and saves the helper selection when supported", async () => {
  fixture.config = { helper: { instanceId: "old" } };
  fixture.api.mockResolvedValue({ helper: {} });
  const host = document.createElement("div");
  const root = createRoot(host);
  try {
    await act(async () => root.render(createElement(HelperModelSettings)));
    const select = host.querySelector<HTMLSelectElement>('select[aria-label="Helper provider"]')!;
    expect(select).not.toBeNull();
    await act(async () => { select.value = ""; select.dispatchEvent(new Event("change", { bubbles: true })); });
    expect(fixture.api).toHaveBeenCalledWith("/api/config", { method: "PUT", body: JSON.stringify({ helper: {} }) });
    expect(fixture.dispatch).toHaveBeenCalledWith({ type: "configStatus", config: { helper: {} } });
  } finally { act(() => root.unmount()); }
});
