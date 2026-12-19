import { act } from "react";
import { createRoot } from "react-dom/client";
import type { Editor } from "@tiptap/core";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import RichEditor from "./RichEditor";

const getOne = vi.hoisted(() => vi.fn());
vi.mock("@cms/lib/pb", () => ({ pb: { collection: () => ({ getOne }) } }));

const host = document.createElement("div");
let root: ReturnType<typeof createRoot>;
const onChange = vi.fn();
beforeEach(() => {
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true);
  document.body.append(host);
  root = createRoot(host);
  onChange.mockClear();
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

async function render(value = "") {
  await act(async () => root.render(<RichEditor value={value} onChange={onChange} />));
  return host.querySelector(".ProseMirror") as HTMLElement & { editor: Editor };
}

it("publishes only the committed IME text", async () => {
  const dom = await render();
  await act(async () => {
    dom.dispatchEvent(new CompositionEvent("compositionstart"));
    dom.editor.commands.insertContent("に");
    dom.editor.commands.insertContentAt({ from: 1, to: 2 }, "日");
  });
  expect(onChange).not.toHaveBeenCalled();
  await act(async () => {
    dom.dispatchEvent(new CompositionEvent("compositionend"));
  });
  expect(onChange.mock.calls).toEqual([["<p>日</p>"]]);
});

it("keeps local edits when an earlier media lookup finishes", async () => {
  let finish!: () => void;
  getOne.mockReturnValueOnce(new Promise(resolve => {
    finish = () => resolve({ path: "/photo.png" });
  }));
  await render();
  const dom = await render('<img src="/api/files/media/abc/photo.png">');
  expect(getOne).toHaveBeenCalled();
  await act(async () => {
    dom.editor.commands.insertContent("本文");
    finish();
  });
  expect(dom.textContent).toBe("本文");
});

it("ignores cancelled composition and immediately publishes ordinary typing", async () => {
  const dom = await render();
  await act(async () => {
    dom.dispatchEvent(new CompositionEvent("compositionstart"));
    dom.editor.commands.insertContent("あ");
    dom.editor.commands.clearContent();
    dom.dispatchEvent(new CompositionEvent("compositionend"));
  });
  expect(onChange).not.toHaveBeenCalled();
  act(() => { dom.editor.commands.insertContent("a"); });
  expect(onChange.mock.calls).toEqual([["<p>a</p>"]]);
});
