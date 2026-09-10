"use client";

import React, { useState, useEffect, useRef } from "react";
import { Pencil, Bold, Italic, List } from "lucide-react";

interface AboutMeSectionProps {
  bio: string;
  onSave?: (newBio: string) => Promise<void>;
  readOnly?: boolean;
}

export default function AboutMeSection({ bio, onSave, readOnly = false }: AboutMeSectionProps) {
  const [isEditingAbout, setIsEditingAbout] = useState(false);
  const [tempBio, setTempBio] = useState("");
  const [saving, setSaving] = useState(false);
  const [activeFormats, setActiveFormats] = useState({
    bold: false,
    italic: false,
    list: false,
  });

  const bioEditorRef = useRef<HTMLDivElement>(null);
  const actionButtonClass = "inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-slate-200 px-3 text-xs font-bold text-slate-900 transition-colors hover:bg-slate-50 dark:border-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-900 cursor-pointer";
  const primaryButtonClass = "inline-flex h-10 items-center justify-center gap-1.5 rounded-md bg-blue-600 px-5 text-xs sm:text-sm font-bold text-white shadow-sm transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer";
  const secondaryButtonClass = "inline-flex h-10 items-center justify-center rounded-md border border-slate-200 px-4 text-xs sm:text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900 cursor-pointer";

  useEffect(() => {
    if (isEditingAbout && bioEditorRef.current) {
      bioEditorRef.current.innerHTML = tempBio;
      setActiveFormats({ bold: false, italic: false, list: false });
    }
  }, [isEditingAbout]);

  const checkActiveFormats = () => {
    if (typeof document === "undefined" || !bioEditorRef.current) return;

    // Only check formatting when focus/selection is explicitly inside the editor
    const selection = window.getSelection();
    if (!selection || selection.rangeCount === 0) {
      setActiveFormats({ bold: false, italic: false, list: false });
      return;
    }

    const anchorNode = selection.anchorNode;
    if (!anchorNode || !bioEditorRef.current.contains(anchorNode)) {
      setActiveFormats({ bold: false, italic: false, list: false });
      return;
    }

    try {
      const isBold = document.queryCommandState("bold");
      const isItalic = document.queryCommandState("italic");
      const isList = document.queryCommandState("insertUnorderedList");

      setActiveFormats({
        bold: !!isBold,
        italic: !!isItalic,
        list: !!isList,
      });
    } catch {
      setActiveFormats({ bold: false, italic: false, list: false });
    }
  };

  const handleStartEdit = () => {
    setTempBio(bio);
    setActiveFormats({ bold: false, italic: false, list: false });
    setIsEditingAbout(true);
  };

  const handleRichTextAction = (action: "bold" | "italic" | "list") => {
    if (!bioEditorRef.current) return;
    bioEditorRef.current.focus();

    if (action === "bold") {
      document.execCommand("bold", false);
    } else if (action === "italic") {
      document.execCommand("italic", false);
    } else if (action === "list") {
      document.execCommand("insertUnorderedList", false);
    }

    setTempBio(bioEditorRef.current.innerHTML);
    checkActiveFormats();
  };

  const handleSaveClick = async () => {
    if (!onSave) return;
    try {
      setSaving(true);
      await onSave(tempBio);
      setIsEditingAbout(false);
    } finally {
      setSaving(false);
    }
  };

  const getToolbarBtnClass = (isActive: boolean) =>
    `w-9 h-9 flex items-center justify-center rounded-md transition-all cursor-pointer ${
      isActive
        ? "bg-blue-100 text-blue-700 dark:bg-blue-900/60 dark:text-blue-300 font-bold border border-blue-300 dark:border-blue-700 shadow-2xs"
        : "text-slate-700 hover:bg-slate-100 hover:text-slate-900 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-100 border border-transparent"
    }`;

  return (
    <div className="flex flex-col gap-6 font-plus-jakarta relative w-full">
      <div className="flex justify-between items-center mb-0">
        <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-zinc-100 tracking-tight">About Me</h2>
        {!readOnly && !isEditingAbout && (
          <button
            onClick={handleStartEdit}
            className={actionButtonClass}
          >
            <Pencil className="w-3.5 h-3.5" /> Edit
          </button>
        )}
      </div>

      {isEditingAbout ? (
        <div className="flex flex-col gap-6 rounded-md border border-dashed border-blue-200 bg-blue-50/30 p-4 sm:p-6 dark:border-blue-900/60 dark:bg-blue-950/10">
          {/* Text Formatting Toolbar */}
          <div className="flex flex-wrap items-center gap-1.5 rounded-md border border-slate-300 bg-white px-2 py-1.5 min-h-[43px] shrink-0 dark:border-zinc-700 dark:bg-zinc-900">
            {/* Bold */}
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                handleRichTextAction("bold");
              }}
              className={getToolbarBtnClass(activeFormats.bold)}
              title="Bold (Ctrl+B)"
            >
              <Bold className="w-[17px] h-[17px] stroke-[2.5]" />
            </button>

            {/* Italic */}
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                handleRichTextAction("italic");
              }}
              className={getToolbarBtnClass(activeFormats.italic)}
              title="Italic (Ctrl+I)"
            >
              <Italic className="w-[17px] h-[17px] stroke-[2.5]" />
            </button>

            <div className="w-[1px] h-6 bg-slate-200 mx-1.5 dark:bg-zinc-800" />

            {/* Bulleted List */}
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                handleRichTextAction("list");
              }}
              className={getToolbarBtnClass(activeFormats.list)}
              title="Bulleted List"
            >
              <List className="w-[17px] h-[17px]" />
            </button>
          </div>

          {/* Textarea */}
          <div
            ref={bioEditorRef}
            contentEditable
            onInput={(e) => {
              setTempBio(e.currentTarget.innerHTML);
              checkActiveFormats();
            }}
            onKeyUp={checkActiveFormats}
            onMouseUp={checkActiveFormats}
            onSelect={checkActiveFormats}
            className="w-full rounded-md border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-medium leading-relaxed text-slate-900 outline-none transition-all focus:border-blue-500 focus:ring-4 focus:ring-blue-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:focus:ring-blue-950/40 resize-none h-[220px] min-h-[220px] overflow-y-auto empty:before:content-[attr(data-placeholder)] empty:before:text-slate-400 dark:empty:before:text-zinc-500 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:mt-1 [&_b]:font-bold [&_strong]:font-bold [&_i]:italic [&_em]:italic"
            data-placeholder="Tell clients about your experience..."
          />

          <div className="flex flex-col-reverse sm:flex-row justify-end items-stretch sm:items-center gap-3 pt-2">
            <button
              onClick={() => setIsEditingAbout(false)}
              className={secondaryButtonClass}
              disabled={saving}
            >
              Cancel
            </button>

            <button
              onClick={handleSaveClick}
              className={primaryButtonClass}
              disabled={saving}
            >
              {saving ? "Saving..." : "Save Changes"}
            </button>
          </div>
        </div>
      ) : (
        <div
          className="text-[#424656] dark:text-zinc-300 font-plus-jakarta text-[15px] font-normal leading-[28.79px] tracking-[0px] whitespace-normal break-words [&_p]:mb-3 [&_p:last-child]:mb-0 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:mt-1 [&_b]:font-bold [&_strong]:font-bold [&_i]:italic [&_em]:italic"
          dangerouslySetInnerHTML={{
            __html: bio || "Tell clients about your experience and skills..."
          }}
        />
      )}
    </div>
  );
}
