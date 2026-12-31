import { EditorContent, useEditor } from "@tiptap/react";
import Link from "@tiptap/extension-link";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";

import { type Editor, mergeAttributes } from "@tiptap/core";
import { useEffect, useRef } from "react";
import { pb } from "@cms/lib/pb";
import { uploadImageAndGetURL } from "@cms/features/editor/mediaUpload";
import { AdminButton } from "@cms/ui/AriaControls";

const LinkedImage = Image.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      href: {
        default: null,
        parseHTML: (element) => element.closest("a")?.getAttribute("href") || null,
      },
      target: {
        default: null,
        parseHTML: (element) => element.closest("a")?.getAttribute("target") || null,
      },
      rel: {
        default: null,
        parseHTML: (element) => element.closest("a")?.getAttribute("rel") || null,
      },
    };
  },
  parseHTML() {
    return [
      { tag: "a[href] img[src]" },
      { tag: "img[src]" },
    ];
  },
  renderHTML({ HTMLAttributes }) {
    const { href, target, rel, ...imageAttributes } = HTMLAttributes;
    const image = ["img", mergeAttributes(this.options.HTMLAttributes, imageAttributes)] as const;

    if (!href) {
      return image;
    }

    return [
      "a",
      mergeAttributes(
        { href },
        target ? { target } : {},
        rel ? { rel } : {}
      ),
      image,
    ] as const;
  },
});

export default function RichEditor({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  const lastValueRef = useRef(value);
  const rewriteSeqRef = useRef(0);
  const mediaCaptionCache = useRef<Map<string, string>>(new Map());

  const rewriteMediaUrls = async (html: string) => {
    const re = /(?:https?:\/\/[^"'\\s)]+)?\/api\/files\/([a-zA-Z0-9_-]+)\/([a-zA-Z0-9_-]+)\/([^"'\\s)]+)/g;
    const matches = [...html.matchAll(re)];
    if (matches.length === 0) return html;

    await Promise.all(
      matches.map(async (match) => {
        const collection = match[1];
        const recordId = match[2];
        if (collection !== "media" && collection !== "pbc_2708086759") return;
        if (mediaCaptionCache.current.has(recordId)) return;
        try {
          const record = await pb.collection("media").getOne(recordId);
          const mediaPath = typeof record.path === "string" ? record.path.trim() : "";
          const fallback = typeof record.caption === "string" ? record.caption.trim() : "";
          if (mediaPath) {
            mediaCaptionCache.current.set(recordId, mediaPath);
          } else if (fallback) {
            mediaCaptionCache.current.set(recordId, fallback);
          }
        } catch {
          // ignore
        }
      })
    );

    return html.replace(re, (full, collection, recordId, filename) => {
      const mediaPath = mediaCaptionCache.current.get(recordId);
      if (!mediaPath) {
        return `/api/files/${collection}/${recordId}/${filename}`;
      }
      if (mediaPath.startsWith("http://") || mediaPath.startsWith("https://")) return mediaPath;
      return mediaPath.startsWith("/") ? mediaPath : `/${mediaPath}`;
    });
  };

  const uploadAndInsertImage = async (file: File, editor: any) => {
    if (!editor) return;
    try {
      const url = await uploadImageAndGetURL(file);
      editor.chain().focus().setImage({ src: url, alt: file.name }).run();
    } catch (err) {
      console.error(err);
      alert("Failed to upload image.");
    }
  };
  const composing = useRef(false);
  const compositionStartHtml = useRef("");
  const publish = (editor: Editor) => {
    if (editor.isDestroyed || composing.current) return;
    const html = editor.getHTML();
    if (html === lastValueRef.current) return;
    lastValueRef.current = html;
    onChange(html);
  };

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ link: false }),
      LinkedImage.configure({
        inline: false,
        allowBase64: false,
      }),
      Link.configure({
        openOnClick: false,
        autolink: true,
        linkOnPaste: true,
        protocols: ["http", "https"],
      }),
    ],
    content: value,
    onUpdate: ({ editor }) => {
      ++rewriteSeqRef.current;
      publish(editor);
    },
    editorProps: {
      handleDOMEvents: {
        compositionstart: () => {
          compositionStartHtml.current = editor?.getHTML() ?? "";
          composing.current = true;
          ++rewriteSeqRef.current;
          return false;
        },
        compositionend: () => {
          composing.current = false;
          // Let ProseMirror process the final DOM mutation before reading HTML.
          queueMicrotask(() => {
            if (editor && !editor.isDestroyed && editor.getHTML() !== compositionStartHtml.current) publish(editor);
          });
          return false;
        },
      },
      handlePaste: (_view, event) => {
        const items = Array.from(event.clipboardData?.items || []);
        const files = items
          .map((item) => (item.kind === "file" ? item.getAsFile() : null))
          .filter((file): file is File => Boolean(file) && file!.type.startsWith("image/"));

        if (files.length === 0) {
          return false;
        }

        event.preventDefault();
        files.forEach((file) => void uploadAndInsertImage(file, editor));
        return true;
      },
      handleDrop: (_view, event) => {
        const files = Array.from(event.dataTransfer?.files || []).filter((file) =>
          file.type.startsWith("image/")
        );
        if (files.length === 0) {
          return false;
        }
        event.preventDefault();
        files.forEach((file) => void uploadAndInsertImage(file, editor));
        return true;
      },
    },
  });



  useEffect(() => {
    if (!editor) return;
    const hasFocus = editor.view?.hasFocus?.() ?? false;
    if (value !== lastValueRef.current && !hasFocus) {
      const seq = ++rewriteSeqRef.current;
      editor.commands.setContent(value || "<p></p>", { emitUpdate: false });
      lastValueRef.current = value;
      if (!value.includes("/api/files/")) return;
      (async () => {
        const rewritten = await rewriteMediaUrls(value || "<p></p>");
        if (seq !== rewriteSeqRef.current || editor.isDestroyed || editor.view.hasFocus() || rewritten === value) return;
        editor.commands.setContent(rewritten || "<p></p>", { emitUpdate: false });
        lastValueRef.current = rewritten;
      })();
    }
  }, [editor, value]);

  if (!editor) return null;

  const setLink = () => {
    if (editor.isActive("image")) {
      const previousUrl = editor.getAttributes("image").href as string | undefined;
      const url = window.prompt("URL", previousUrl ?? "https://");
      if (url === null) return;

      const trimmed = url.trim();
      if (!trimmed) {
        editor.chain().focus().updateAttributes("image", { href: null, target: null, rel: null }).run();
        return;
      }

      const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
      editor.chain().focus().updateAttributes("image", { href: normalized, target: null, rel: null }).run();
      return;
    }

    const previousUrl = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt("URL", previousUrl ?? "https://");
    if (url === null) return;

    const trimmed = url.trim();
    if (!trimmed) {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }

    const normalized = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
    editor.chain().focus().extendMarkRange("link").setLink({ href: normalized }).run();
  };

  return (
    <div className="editor">
      <div aria-label="Rich text formatting" className="mdst-toolbar editor-toolbar" role="toolbar">
        <div className="mdst-toolbar__group mdst-toolbar__group--attached">
          <AdminButton
            small
            ariaLabel="Toggle bold"
            ariaPressed={editor.isActive("bold")}
            onPress={() => editor.chain().focus().toggleBold().run()}
            type="button"
          >
            B
          </AdminButton>
          <AdminButton
            small
            ariaLabel="Toggle italic"
            ariaPressed={editor.isActive("italic")}
            onPress={() => editor.chain().focus().toggleItalic().run()}
            type="button"
          >
            I
          </AdminButton>
          <AdminButton
            small
            ariaLabel="Toggle heading level 2"
            ariaPressed={editor.isActive("heading", { level: 2 })}
            onPress={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
            type="button"
          >
            H2
          </AdminButton>
          <AdminButton
            small
            ariaLabel="Toggle bullet list"
            ariaPressed={editor.isActive("bulletList")}
            onPress={() => editor.chain().focus().toggleBulletList().run()}
            type="button"
          >
            •
          </AdminButton>
        </div>
        <div className="mdst-toolbar__group mdst-toolbar__group--attached">
          <AdminButton
            small
            ariaLabel="Toggle inline code"
            ariaPressed={editor.isActive("code")}
            onPress={() => editor.chain().focus().toggleCode().run()}
            type="button"
          >
            {"</>"}
          </AdminButton>
          <AdminButton
            small
            ariaLabel="Toggle code block"
            ariaPressed={editor.isActive("codeBlock")}
            onPress={() => editor.chain().focus().toggleCodeBlock().run()}
            type="button"
          >
            {"{ }"}
          </AdminButton>
        </div>
        <div className="mdst-toolbar__group mdst-toolbar__group--attached">
          <AdminButton small ariaLabel="Set link" ariaPressed={editor.isActive("link")} onPress={setLink} type="button">
            Link
          </AdminButton>
          <AdminButton
            small
            ariaLabel="Remove link"
            onPress={() => {
              if (editor.isActive("image")) {
                editor.chain().focus().updateAttributes("image", { href: null, target: null, rel: null }).run();
                return;
              }
              editor.chain().focus().unsetLink().run();
            }}
            type="button"
          >
            Unlink
          </AdminButton>
        </div>
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
