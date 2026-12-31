import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  AdminButton,
  AdminCheckboxField,
  AdminCheckboxGroupField,
  AdminConfirmDialog,
  AdminFileField,
  AdminSelectField,
  AdminTabs,
  AdminTextField,
} from "./AriaControls";

let host: HTMLDivElement;
let root: Root;

beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  host = document.body.appendChild(document.createElement("div"));
  root = createRoot(host);
  // jsdom may not implement modal dialogs.
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    if (!this.open) return;
    this.open = false;
    this.dispatchEvent(new Event("close"));
  };
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

const render = (node: React.ReactNode) => act(async () => root.render(node));
const find = <T extends Element>(selector: string) => host.querySelector<T>(selector)!;

it("maps button variants to modest-ui classes", async () => {
  await render(<AdminButton danger small variant="solid">Delete</AdminButton>);
  expect(find("button").className).toBe("mdst-button mdst-button--solid mdst-danger mdst-button--sm");
});

it("links a field to its label and error", async () => {
  await render(<AdminTextField error="Slug is required." label="Slug" onChange={vi.fn()} value="" />);
  const input = find<HTMLInputElement>("input");
  expect(input.labels?.[0].textContent).toBe("Slug");
  expect(input.getAttribute("aria-invalid")).toBe("true");
  expect(document.getElementById(input.getAttribute("aria-describedby")!)?.textContent).toBe("Slug is required.");
});

it("reveals and hides a password", async () => {
  await render(<AdminTextField label="Password" onChange={vi.fn()} type="password" value="secret" />);
  const input = find<HTMLInputElement>("input.mdst-input");
  const toggle = find<HTMLInputElement>('input[type="checkbox"]');
  expect(input.type).toBe("password");
  await act(async () => toggle.click());
  expect(input.type).toBe("text");
  await act(async () => toggle.click());
  expect(input.type).toBe("password");
});

it("announces toggles as switches", async () => {
  const onChange = vi.fn();
  await render(<AdminCheckboxField ariaLabel="Show tags" checked={false} label="" onChange={onChange} toggle />);
  await act(async () => find<HTMLInputElement>('[role="switch"]').click());
  expect(onChange).toHaveBeenCalledWith(true);
});

it("adds and removes checkbox group values", async () => {
  const onChange = vi.fn();
  const options = ["en", "ja"].map((value) => ({ value, label: value }));
  await render(<AdminCheckboxGroupField label="Locales" onChange={onChange} options={options} values={["en"]} />);
  const [en, ja] = host.querySelectorAll("input");
  await act(async () => ja.click());
  await act(async () => en.click());
  expect(onChange.mock.calls).toEqual([[["en", "ja"]], [[]]]);
});

it("shows the placeholder instead of the first option for an unknown value", async () => {
  await render(
    <AdminSelectField label="Model" onChange={vi.fn()} options={[{ value: "a", label: "A" }]} placeholder="Pick a model" value="" />
  );
  expect(find<HTMLSelectElement>("select").selectedOptions[0].textContent).toBe("Pick a model");
});

it("reports a dismissed dialog once and stays quiet when the parent closes it", async () => {
  const onCancel = vi.fn();
  const dialog = (open: boolean) => (
    <AdminConfirmDialog message="Sure?" onCancel={onCancel} onConfirm={vi.fn()} open={open} title="Delete page" />
  );
  await render(dialog(true));
  const element = find<HTMLDialogElement>("dialog");
  expect(element.open).toBe(true);
  // Escape closes a native dialog without going through React.
  await act(async () => element.close());
  expect(onCancel).toHaveBeenCalledOnce();
  await render(dialog(false));
  await render(dialog(true));
  await render(dialog(false));
  expect(element.open).toBe(false);
  expect(onCancel).toHaveBeenCalledOnce();
});

it("clears the native file input when the form resets", async () => {
  const file = new File(["x"], "photo.png");
  await render(<AdminFileField files={[file]} label="Image" onSelect={vi.fn()} />);
  const setValue = vi.spyOn(find<HTMLInputElement>("input"), "value", "set");
  await render(<AdminFileField files={[]} label="Image" onSelect={vi.fn()} />);
  expect(setValue).toHaveBeenCalledWith("");
});

it("marks only the selected tab active", async () => {
  const onSelectionChange = vi.fn();
  const tabs = ["write", "preview"].map((id) => ({ id, label: id, panel: `${id} panel` }));
  await render(<AdminTabs label="Mode" onSelectionChange={onSelectionChange} selectedKey="write" tabs={tabs} />);
  const states = [...host.querySelectorAll('[role="tab"]')].map((tab) => tab.getAttribute("data-state"));
  expect(states).toEqual(["active", "inactive"]);
  expect(find('[role="tabpanel"]').textContent).toBe("write panel");
});
