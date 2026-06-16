"use client";

/**
 * RichTextEditor — minimal dependency-free rich-text editor built on
 * contentEditable + document.execCommand. Produces an HTML string stored as the
 * READING lesson `body`. Keeps the bundle lean; can be swapped for TipTap later.
 */
import { useEffect, useRef } from "react";
import { Bold, Italic, Heading2, List, ListOrdered, Link2, Quote } from "lucide-react";

export function RichTextEditor({
  value,
  onChange,
}: {
  value: string;
  onChange: (html: string) => void;
}) {
  const ref = useRef<HTMLDivElement | null>(null);

  // Initialise once from value (uncontrolled thereafter to preserve caret).
  useEffect(() => {
    if (ref.current && ref.current.innerHTML !== value) {
      ref.current.innerHTML = value || "";
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function exec(command: string, arg?: string) {
    document.execCommand(command, false, arg);
    ref.current?.focus();
    emit();
  }

  function emit() {
    if (ref.current) onChange(ref.current.innerHTML);
  }

  function addLink() {
    const url = window.prompt("Link URL (https://…)");
    if (url) exec("createLink", url);
  }

  return (
    <div className="overflow-hidden rounded-xl border border-outline-variant/50">
      <div className="flex flex-wrap items-center gap-1 border-b border-outline-variant/40 bg-surface-container px-2 py-1.5">
        <TbBtn onClick={() => exec("bold")} title="Bold"><Bold className="h-4 w-4" /></TbBtn>
        <TbBtn onClick={() => exec("italic")} title="Italic"><Italic className="h-4 w-4" /></TbBtn>
        <TbBtn onClick={() => exec("formatBlock", "<h2>")} title="Heading"><Heading2 className="h-4 w-4" /></TbBtn>
        <TbBtn onClick={() => exec("formatBlock", "<blockquote>")} title="Quote"><Quote className="h-4 w-4" /></TbBtn>
        <TbBtn onClick={() => exec("insertUnorderedList")} title="Bulleted list"><List className="h-4 w-4" /></TbBtn>
        <TbBtn onClick={() => exec("insertOrderedList")} title="Numbered list"><ListOrdered className="h-4 w-4" /></TbBtn>
        <TbBtn onClick={addLink} title="Insert link"><Link2 className="h-4 w-4" /></TbBtn>
      </div>
      <div
        ref={ref}
        contentEditable
        suppressContentEditableWarning
        onInput={emit}
        onBlur={emit}
        role="textbox"
        aria-multiline="true"
        aria-label="Article content"
        className="prose prose-sm max-w-none min-h-[220px] bg-white px-4 py-3 text-sm text-on-surface focus:outline-none"
      />
    </div>
  );
}

function TbBtn({
  onClick,
  title,
  children,
}: {
  onClick: () => void;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      title={title}
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      className="rounded-md p-1.5 text-on-surface-variant hover:bg-surface-container-high"
    >
      {children}
    </button>
  );
}
