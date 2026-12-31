import { useMemo, useRef, type ClipboardEvent } from "react";
import { renderHtmlToMarkdown, renderMarkdownToHtml } from "@cms/utils/markdown";
import { uploadImageAndGetURL } from "@cms/features/editor/mediaUpload";
import RichEditor from "@cms/features/editor/RichEditor";
import { AdminSelectField, AdminTabs } from "@cms/ui/AriaControls";

export type EditorMode = "rich" | "markdown";
export type MarkdownViewMode = "write" | "preview";

type ContentEditorFieldProps = {
  body: string;
  markdownBody: string;
  editorMode: EditorMode;
  markdownViewMode: MarkdownViewMode;
  onBodyChange: (value: string) => void;
  onMarkdownBodyChange: (value: string) => void;
  onEditorModeChange: (mode: EditorMode) => void;
  onMarkdownViewModeChange: (mode: MarkdownViewMode) => void;
  error?: string;
};

export default function ContentEditorField({
  body,
  markdownBody,
  editorMode,
  markdownViewMode,
  onBodyChange,
  onMarkdownBodyChange,
  onEditorModeChange,
  onMarkdownViewModeChange,
  error,
}: ContentEditorFieldProps) {
  const markdownTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const previewHtml = useMemo(() => {
    if (markdownViewMode !== "preview") return "";
    return renderMarkdownToHtml(markdownBody, { highlightCode: true });
  }, [markdownBody, markdownViewMode]);

  const handleEditorModeChange = (next: EditorMode) => {
    if (editorMode === "markdown" && next === "rich") {
      onBodyChange(renderMarkdownToHtml(markdownBody, { highlightCode: false }));
    }
    if (editorMode === "rich" && next === "markdown") {
      onMarkdownBodyChange(renderHtmlToMarkdown(body));
    }
    onEditorModeChange(next);
    onMarkdownViewModeChange("write");
  };

  const handleMarkdownImagePaste = async (event: ClipboardEvent<HTMLTextAreaElement>) => {
    const files = Array.from(event.clipboardData?.items || [])
      .map((item) => (item.kind === "file" ? item.getAsFile() : null))
      .filter((file): file is File => Boolean(file) && file!.type.startsWith("image/"));
    if (files.length === 0) return;

    event.preventDefault();
    const textarea = markdownTextareaRef.current;
    const start = textarea?.selectionStart ?? markdownBody.length;
    const end = textarea?.selectionEnd ?? markdownBody.length;

    try {
      const urls = await Promise.all(files.map((file) => uploadImageAndGetURL(file)));
      const insertion = urls
        .map((url, index) => {
          const file = files[index];
          const alt = (file?.name || "image").replace(/\.[^/.]+$/, "");
          return `![${alt}](${url})`;
        })
        .join("\n");
      const next = `${markdownBody.slice(0, start)}${insertion}${markdownBody.slice(end)}`;
      onMarkdownBodyChange(next);
    } catch (err) {
      console.error(err);
      alert("Failed to upload image.");
    }
  };

  return (
    <div className="admin-field">
      <div className="admin-field-head">
        <div>
          <strong>Content</strong>
          <p className="admin-note">
            Use Rich editor for visual drafting and Markdown when you need tighter control over code-heavy posts.
          </p>
        </div>
        <AdminSelectField
          label="Editor mode"
          value={editorMode}
          onChange={(value) => handleEditorModeChange(value as EditorMode)}
          options={[
            { value: "rich", label: "Rich editor" },
            { value: "markdown", label: "Markdown" },
          ]}
        />
      </div>
      {editorMode === "rich" ? (
        <RichEditor value={body} onChange={onBodyChange} />
      ) : (
        <div className="admin-markdown-panel">
          <AdminTabs
            label="Markdown editor mode"
            selectedKey={markdownViewMode}
            onSelectionChange={onMarkdownViewModeChange}
            tabs={[
              {
                id: "write",
                label: "Write",
                panel: (
                  <textarea
                    aria-invalid={error ? true : undefined}
                    aria-label="Markdown content"
                    className="mdst-input mdst-mono"
                    ref={markdownTextareaRef}
                    value={markdownBody}
                    rows={14}
                    onPaste={(e) => void handleMarkdownImagePaste(e)}
                    onChange={(e) => onMarkdownBodyChange(e.target.value)}
                    placeholder="Write Markdown here…"
                  />
                ),
              },
              {
                id: "preview",
                label: "Preview",
                panel: (
                  <div
                    className="admin-markdown-preview"
                    dangerouslySetInnerHTML={{ __html: previewHtml }}
                  />
                ),
              },
            ]}
          />
        </div>
      )}
      {error ? <small className="admin-field-error" role="alert">{error}</small> : null}
    </div>
  );
}
