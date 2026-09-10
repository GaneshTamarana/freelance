import {
    ArrowsInSimple,
    ArrowsOutSimple,
    CodeBlock,
    CodeSimple,
    ColumnsPlusLeft,
    ColumnsPlusRight,
    HighlighterCircle,
    KeyReturn,
    LinkBreak,
    Link as LinkIcon,
    ListBullets,
    ListNumbers,
    Minus,
    Paragraph,
    Plus,
    RowsPlusBottom,
    RowsPlusTop,
    Table as TableIcon,
    TextAlignCenter,
    TextAlignJustify,
    TextAlignLeft,
    TextAlignRight,
    TextB,
    TextHFive,
    TextHFour,
    TextHOne,
    TextHSix,
    TextHThree,
    TextHTwo,
    TextIndent,
    TextItalic,
    TextOutdent,
    TextStrikethrough,
    TextUnderline,
    TrashSimple,
} from "@phosphor-icons/react";
import Highlight from "@tiptap/extension-highlight";
import { Table } from "@tiptap/extension-table";
import { TableRow } from "@tiptap/extension-table-row";
import { TableCell } from "@tiptap/extension-table-cell";
import { TableHeader } from "@tiptap/extension-table-header";
import TextAlign from "@tiptap/extension-text-align";
import LinkExtension from "@tiptap/extension-link";
import { Placeholder } from "@tiptap/extension-placeholder";
import {
    type Editor,
    EditorContent,
    EditorContext,
    type UseEditorOptions,
    useEditor,
    useEditorState,
} from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import * as VisuallyHidden from "@radix-ui/react-visually-hidden";
import { useMemo, useState, forwardRef, useImperativeHandle, useEffect } from "react";
import { toast } from "sonner";
import { match } from "ts-pattern";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import {
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { sanitizeHtml } from "@/lib/sanitize";
import { cn } from "@/lib/utils";
import { Toggle } from "@/components/ui/toggle";
import styles from "./rich-input.module.css";

const extensions = [
    StarterKit.configure({
        heading: {
            levels: [1, 2, 3, 4, 5, 6],
        },
        codeBlock: {
            enableTabIndentation: true,
        },
        link: false, // Disable built-in link to avoid duplication
    }),
    Highlight.configure({
        HTMLAttributes: {
            class: "rounded-md px-0.5 py-px bg-yellow-200 dark:bg-yellow-800",
        },
    }),
    TextAlign.configure({ types: ["heading", "paragraph", "listItem"] }),
    Table.configure({
        resizable: true,
    }),
    TableRow,
    TableCell,
    TableHeader,
    LinkExtension.configure({
        openOnClick: false,
        HTMLAttributes: {
            class: "text-blue-600 underline cursor-pointer",
        },
    }),
] as any[];

export interface RichInputRef {
    editor: Editor | null;
}

type Props = UseEditorOptions & {
    value: string;
    onChange: (value: string) => void;
    style?: React.CSSProperties;
    className?: string;
    editorClassName?: string;
    toolbarContent?: React.ReactNode;
    children?: React.ReactNode;
    hideTable?: boolean;
    placeholder?: string;
};

export const RichInput = forwardRef<RichInputRef, Props>(({ value, onChange, style, className, editorClassName, toolbarContent, children, hideTable, placeholder, ...options }, ref) => {
    const [isFullscreen, setIsFullscreen] = useState(false);

    const editor = useEditor({
        ...options,
        extensions: useMemo(() => {
            const base = [
                ...extensions,
                ...(options.extensions || []),
                Placeholder.configure({
                    placeholder: placeholder || "Write something...",
                    emptyEditorClass: "is-editor-empty",
                }),
            ];

            const uniqueExtensions = new Map();
            base.forEach((ext: any) => {
                const name = ext?.name || ext?.config?.name;
                if (name) {
                    uniqueExtensions.set(name, ext);
                } else if (ext) {
                    // Fallback for extensions without names (rare in Tiptap)
                    uniqueExtensions.set(Math.random(), ext);
                }
            });

            return Array.from(uniqueExtensions.values());
        }, [options.extensions, placeholder]),
        content: value,
        immediatelyRender: false,
        shouldRerenderOnTransaction: false,
        editorProps: {
            attributes: {
                spellcheck: "false",
                "data-editor": "true",
                "data-fullscreen": isFullscreen ? "true" : "false",
                class: cn(
                    "group/editor overflow-y-auto p-0 pb-4",
                    "outline-none focus-visible:ring-0 whitespace-pre-wrap",
                    "data-[fullscreen=false]:max-h-[500px] data-[fullscreen=false]:min-h-[200px]",
                    "data-[fullscreen=true]:max-h-none data-[fullscreen=true]:min-h-full",
                    styles.tiptap_content,
                    styles.editor_content,
                    editorClassName,
                ),
            },
        },
        onUpdate: ({ editor }: { editor: Editor }) => {
            onChange(editor.getHTML());
        },
    });

    useEffect(() => {
        if (editor && value !== undefined && value !== editor.getHTML()) {
            editor.commands.setContent(value);
        }
    }, [value, editor]);

    useImperativeHandle(ref, () => ({
        editor
    }));

    const providerValue = useMemo(() => ({ editor }), [editor]);

    if (!editor) return null;

    const editorElement = (
        <div className="relative">
            <EditorToolbar editor={editor} isFullscreen={isFullscreen} hideTable={hideTable}>
                {toolbarContent}
            </EditorToolbar>

            <EditorContent editor={editor} />

            <Button
                size="icon"
                variant="secondary"
                className="absolute right-2 bottom-2 size-7"
                title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
                onClick={() => setIsFullscreen(!isFullscreen)}
            >
                {isFullscreen ? <ArrowsInSimple className="size-4" /> : <ArrowsOutSimple className="size-4" />}
            </Button>
            {children}
        </div>
    );

    if (isFullscreen) {
        return (
            <EditorContext value={providerValue}>
                <div className={cn("rounded-md", className)} style={style as any}>
                    {/* Placeholder to maintain layout */}
                    <div className="h-[200px] rounded-md border border-dashed" />
                </div>

                <Dialog open={isFullscreen} onOpenChange={setIsFullscreen}>
                    <DialogContent className="z-[200] flex h-[95svh] max-h-none! w-[95svw] max-w-none! flex-col p-4 sm:max-w-none! 2xl:max-w-none!">
                        <VisuallyHidden.Root>
                            <DialogTitle>Fullscreen Editor</DialogTitle>
                            <DialogDescription>Edit content in fullscreen mode</DialogDescription>
                        </VisuallyHidden.Root>
                        {editorElement}
                    </DialogContent>
                </Dialog>
            </EditorContext>
        );
    }

    return (
        <EditorContext value={providerValue}>
            <div className={cn("rounded-md", className)} style={style as any}>
                {editorElement}
            </div>
        </EditorContext>
    );
});

function EditorToolbar({ editor, isFullscreen, children, hideTable }: { editor: Editor; isFullscreen: boolean; children?: React.ReactNode; hideTable?: boolean }) {
    // Replaced usePrompt with direct window.prompt for now
    const promptValue = async (message: string, defaultValue = "") => {
        return window.prompt(message, defaultValue);
    };

    const state = useEditorState({
        editor,
        selector: ({ editor: ctx }: { editor: Editor }) => {
            return {
                // Bold
                isBold: ctx.isActive("bold") ?? false,
                canBold: ctx.can().chain().toggleBold().run() ?? false,
                toggleBold: () => ctx.chain().focus().toggleBold().run(),

                // Italic
                isItalic: ctx.isActive("italic") ?? false,
                canItalic: ctx.can().chain().toggleItalic().run() ?? false,
                toggleItalic: () => ctx.chain().focus().toggleItalic().run(),

                // Underline
                isUnderline: ctx.isActive("underline") ?? false,
                canUnderline: ctx.can().chain().toggleUnderline().run() ?? false,
                toggleUnderline: () => ctx.chain().focus().toggleUnderline().run(),

                // Strike
                isStrike: ctx.isActive("strike") ?? false,
                canStrike: ctx.can().chain().toggleStrike().run() ?? false,
                toggleStrike: () => ctx.chain().focus().toggleStrike().run(),

                // Highlight
                isHighlight: ctx.isActive("highlight") ?? false,
                canHighlight: ctx.can().chain().toggleHighlight().run() ?? false,
                toggleHighlight: () => ctx.chain().focus().toggleHighlight().run(),

                // Heading 1
                isHeading1: ctx.isActive("heading", { level: 1 }) ?? false,
                canHeading1: ctx.can().chain().toggleHeading({ level: 1 }).run() ?? false,
                toggleHeading1: () => ctx.chain().focus().toggleHeading({ level: 1 }).run(),

                // Heading 2
                isHeading2: ctx.isActive("heading", { level: 2 }) ?? false,
                canHeading2: ctx.can().chain().toggleHeading({ level: 2 }).run() ?? false,
                toggleHeading2: () => ctx.chain().focus().toggleHeading({ level: 2 }).run(),

                // Heading 3
                isHeading3: ctx.isActive("heading", { level: 3 }) ?? false,
                canHeading3: ctx.can().chain().toggleHeading({ level: 3 }).run() ?? false,
                toggleHeading3: () => ctx.chain().focus().toggleHeading({ level: 3 }).run(),

                // Heading 4
                isHeading4: ctx.isActive("heading", { level: 4 }) ?? false,
                canHeading4: ctx.can().chain().toggleHeading({ level: 4 }).run() ?? false,
                toggleHeading4: () => ctx.chain().focus().toggleHeading({ level: 4 }).run(),

                // Heading 5
                isHeading5: ctx.isActive("heading", { level: 5 }) ?? false,
                canHeading5: ctx.can().chain().toggleHeading({ level: 5 }).run() ?? false,
                toggleHeading5: () => ctx.chain().focus().toggleHeading({ level: 5 }).run(),

                // Heading 6
                isHeading6: ctx.isActive("heading", { level: 6 }) ?? false,
                canHeading6: ctx.can().chain().toggleHeading({ level: 6 }).run() ?? false,
                toggleHeading6: () => ctx.chain().focus().toggleHeading({ level: 6 }).run(),

                // Paragraph
                isParagraph: ctx.isActive("paragraph") ?? false,
                canParagraph: ctx.can().chain().setParagraph().run() ?? false,
                setParagraph: () => ctx.chain().focus().setParagraph().run(),

                // Left Align
                isLeftAlign: ctx.isActive({ textAlign: "left" }) ?? false,
                canLeftAlign: ctx.can().chain().toggleTextAlign("left").run() ?? false,
                toggleLeftAlign: () => ctx.chain().focus().toggleTextAlign("left").run(),

                // Center Align
                isCenterAlign: ctx.isActive({ textAlign: "center" }) ?? false,
                canCenterAlign: ctx.can().chain().toggleTextAlign("center").run() ?? false,
                toggleCenterAlign: () => ctx.chain().focus().toggleTextAlign("center").run(),

                // Right Align
                isRightAlign: ctx.isActive({ textAlign: "right" }) ?? false,
                canRightAlign: ctx.can().chain().toggleTextAlign("right").run() ?? false,
                toggleRightAlign: () => ctx.chain().focus().toggleTextAlign("right").run(),

                // Justify Align
                isJustifyAlign: ctx.isActive({ textAlign: "justify" }) ?? false,
                canJustifyAlign: ctx.can().chain().toggleTextAlign("justify").run() ?? false,
                toggleJustifyAlign: () => ctx.chain().focus().toggleTextAlign("justify").run(),

                // Bullet List
                isBulletList: ctx.isActive("bulletList") ?? false,
                canBulletList: ctx.can().chain().toggleBulletList().run() ?? false,
                toggleBulletList: () => ctx.chain().focus().toggleBulletList().run(),

                // Ordered List
                isOrderedList: ctx.isActive("orderedList") ?? false,
                canOrderedList: ctx.can().chain().toggleOrderedList().run() ?? false,
                toggleOrderedList: () => ctx.chain().focus().toggleOrderedList().run(),

                // Outdent List Item
                canLiftListItem: ctx.can().chain().liftListItem("listItem").run() ?? false,
                liftListItem: () => ctx.chain().focus().liftListItem("listItem").run(),

                // Indent List Item
                canSinkListItem: ctx.can().chain().sinkListItem("listItem").run() ?? false,
                sinkListItem: () => ctx.chain().focus().sinkListItem("listItem").run(),

                // Link
                isLink: ctx.isActive("link") ?? false,
                setLink: async () => {
                    const url = await promptValue("Please enter the URL you want to link to:", "https://");

                    if (!url || url.trim() === "") {
                        ctx.chain().focus().unsetLink().run();
                        return;
                    }

                    if (!z.string().url().safeParse(url).success) {
                        toast.error("The URL you entered is not valid.", {
                            description: "Valid URLs must start with http:// or https://.",
                        });
                        return;
                    }

                    ctx.chain().focus().setLink({ href: url, target: "_blank", rel: "noopener nofollow" }).run();
                },
                unsetLink: () => ctx.chain().focus().unsetLink().run(),

                // Inline Code
                isInlineCode: ctx.isActive("code") ?? false,
                canInlineCode: ctx.can().chain().toggleCode().run() ?? false,
                toggleInlineCode: () => ctx.chain().focus().toggleCode().run(),

                // Code Block
                isCodeBlock: ctx.isActive("codeBlock") ?? false,
                canCodeBlock: ctx.can().chain().toggleCodeBlock().run() ?? false,
                toggleCodeBlock: () => ctx.chain().focus().toggleCodeBlock().run(),

                // Table
                insertTable: () => ctx.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(),
                canInsertTable: ctx.can().chain().insertTable().run() ?? false,
                addColumnBefore: () => ctx.chain().focus().addColumnBefore().run(),
                canAddColumnBefore: ctx.can().chain().addColumnBefore().run() ?? false,
                addColumnAfter: () => ctx.chain().focus().addColumnAfter().run(),
                canAddColumnAfter: ctx.can().chain().addColumnAfter().run() ?? false,
                addRowBefore: () => ctx.chain().focus().addRowBefore().run(),
                canAddRowBefore: ctx.can().chain().addRowBefore().run() ?? false,
                addRowAfter: () => ctx.chain().focus().addRowAfter().run(),
                canAddRowAfter: ctx.can().chain().addRowAfter().run() ?? false,
                deleteColumn: () => ctx.chain().focus().deleteColumn().run(),
                canDeleteColumn: ctx.can().chain().deleteColumn().run() ?? false,
                deleteRow: () => ctx.chain().focus().deleteRow().run(),
                canDeleteRow: ctx.can().chain().deleteRow().run() ?? false,
                deleteTable: () => ctx.chain().focus().deleteTable().run(),
                canDeleteTable: ctx.can().chain().deleteTable().run() ?? false,

                // Hard Break
                setHardBreak: () => ctx.chain().focus().setHardBreak().run(),

                // Horizontal Rule
                setHorizontalRule: () => ctx.chain().focus().setHorizontalRule().run(),
            };
        },
    });

    const btnClass = "rounded-xl transition-all duration-200 hover:bg-white hover:shadow-sm active:scale-95 text-slate-500 data-[state=on]:bg-white data-[state=on]:text-blue-600 data-[state=on]:shadow-sm cursor-pointer";

    return (
        <div className="flex flex-wrap items-center gap-1 p-1.5 bg-slate-100/50 backdrop-blur-sm rounded-2xl mb-4 border-none shadow-none">
            <Toggle
                size="sm"
                tabIndex={-1}
                className={btnClass}
                title="Bold"
                pressed={state.isBold}
                disabled={!state.canBold}
                onPressedChange={state.toggleBold}
            >
                <TextB className="size-4" />
            </Toggle>

            <Toggle
                size="sm"
                tabIndex={-1}
                className={btnClass}
                title="Italic"
                pressed={state.isItalic}
                disabled={!state.canItalic}
                onPressedChange={state.toggleItalic}
            >
                <TextItalic className="size-4" />
            </Toggle>

            <Toggle
                size="sm"
                tabIndex={-1}
                className={btnClass}
                title="Underline"
                pressed={state.isUnderline}
                disabled={!state.canUnderline}
                onPressedChange={state.toggleUnderline}
            >
                <TextUnderline className="size-4" />
            </Toggle>

            <Toggle
                size="sm"
                tabIndex={-1}
                className={btnClass}
                title="Strike"
                pressed={state.isStrike}
                disabled={!state.canStrike}
                onPressedChange={state.toggleStrike}
            >
                <TextStrikethrough className="size-4" />
            </Toggle>

            <Toggle
                size="sm"
                tabIndex={-1}
                className={btnClass}
                title="Highlight"
                pressed={state.isHighlight}
                disabled={!state.canHighlight}
                onPressedChange={state.toggleHighlight}
            >
                <HighlighterCircle className="size-4" />
            </Toggle>

            <div className="mx-1 h-4 w-px bg-slate-200/50" />

            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button size="sm" tabIndex={-1} variant="ghost" className={btnClass} title="Text Size">
                        {match(state as any)
                            .otherwise(() => (
                                <Paragraph className="size-4" />
                            ))}
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                    <DropdownMenuCheckboxItem
                        disabled={!state.canParagraph}
                        checked={state.isParagraph}
                        onCheckedChange={state.setParagraph}
                    >
                        Paragraph
                    </DropdownMenuCheckboxItem>
                    <DropdownMenuSeparator />
                    <DropdownMenuCheckboxItem
                        disabled={!state.canHeading1}
                        checked={state.isHeading1}
                        onCheckedChange={state.toggleHeading1}
                    >
                        Heading 1
                    </DropdownMenuCheckboxItem>
                    <DropdownMenuCheckboxItem
                        disabled={!state.canHeading2}
                        checked={state.isHeading2}
                        onCheckedChange={state.toggleHeading2}
                    >
                        Heading 2
                    </DropdownMenuCheckboxItem>
                    <DropdownMenuCheckboxItem
                        disabled={!state.canHeading3}
                        checked={state.isHeading3}
                        onCheckedChange={state.toggleHeading3}
                    >
                        Heading 3
                    </DropdownMenuCheckboxItem>
                    <DropdownMenuCheckboxItem
                        disabled={!state.canHeading4}
                        checked={state.isHeading4}
                        onCheckedChange={state.toggleHeading4}
                    >
                        Heading 4
                    </DropdownMenuCheckboxItem>
                    <DropdownMenuCheckboxItem
                        disabled={!state.canHeading5}
                        checked={state.isHeading5}
                        onCheckedChange={state.toggleHeading5}
                    >
                        Heading 5
                    </DropdownMenuCheckboxItem>
                    <DropdownMenuCheckboxItem
                        disabled={!state.canHeading6}
                        checked={state.isHeading6}
                        onCheckedChange={state.toggleHeading6}
                    >
                        Heading 6
                    </DropdownMenuCheckboxItem>
                </DropdownMenuContent>
            </DropdownMenu>

            <DropdownMenu>
                <DropdownMenuTrigger asChild>
                    <Button size="sm" tabIndex={-1} variant="ghost" className={btnClass}>
                        {match(state as any)
                            .otherwise(() => (
                                <TextAlignLeft className="size-4" />
                            ))}
                    </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                    <DropdownMenuCheckboxItem
                        disabled={!state.canLeftAlign}
                        checked={state.isLeftAlign}
                        onCheckedChange={state.toggleLeftAlign}
                    >
                        Left Align
                    </DropdownMenuCheckboxItem>
                    <DropdownMenuCheckboxItem
                        disabled={!state.canCenterAlign}
                        checked={state.isCenterAlign}
                        onCheckedChange={state.toggleCenterAlign}
                    >
                        Center Align
                    </DropdownMenuCheckboxItem>
                    <DropdownMenuCheckboxItem
                        disabled={!state.canRightAlign}
                        checked={state.isRightAlign}
                        onCheckedChange={state.toggleRightAlign}
                    >
                        Right Align
                    </DropdownMenuCheckboxItem>
                    <DropdownMenuCheckboxItem
                        disabled={!state.canJustifyAlign}
                        checked={state.isJustifyAlign}
                        onCheckedChange={state.toggleJustifyAlign}
                    >
                        Justify Align
                    </DropdownMenuCheckboxItem>
                </DropdownMenuContent>
            </DropdownMenu>

            <div className="mx-1 h-4 w-px bg-slate-200/50" />

            <Toggle
                size="sm"
                tabIndex={-1}
                className={btnClass}
                title="Bullet List"
                pressed={state.isBulletList}
                disabled={!state.canBulletList}
                onPressedChange={state.toggleBulletList}
            >
                <ListBullets className="size-4" />
            </Toggle>

            <Toggle
                size="sm"
                tabIndex={-1}
                className={btnClass}
                title="Ordered List"
                pressed={state.isOrderedList}
                disabled={!state.canOrderedList}
                onPressedChange={state.toggleOrderedList}
            >
                <ListNumbers className="size-4" />
            </Toggle>

            <Button
                size="sm"
                tabIndex={-1}
                variant="ghost"
                className={btnClass}
                disabled={!state.canLiftListItem}
                onClick={state.liftListItem}
            >
                <TextOutdent className="size-4" />
            </Button>

            <Button
                size="sm"
                tabIndex={-1}
                variant="ghost"
                className={btnClass}
                disabled={!state.canSinkListItem}
                onClick={state.sinkListItem}
            >
                <TextIndent className="size-4" />
            </Button>

            <div className="mx-1 h-4 w-px bg-slate-200/50" />

            {state.isLink ? (
                <Button
                    size="sm"
                    tabIndex={-1}
                    variant="ghost"
                    className={btnClass}
                    onClick={state.unsetLink}
                >
                    <LinkBreak className="size-4" />
                </Button>
            ) : (
                <Button
                    size="sm"
                    tabIndex={-1}
                    variant="ghost"
                    className={btnClass}
                    onClick={state.setLink}
                >
                    <LinkIcon className="size-4" />
                </Button>
            )}

            <Toggle
                size="sm"
                tabIndex={-1}
                className={btnClass}
                title="Inline Code"
                pressed={state.isInlineCode}
                disabled={!state.canInlineCode}
                onPressedChange={state.toggleInlineCode}
            >
                <CodeSimple className="size-4" />
            </Toggle>

            <Toggle
                size="sm"
                tabIndex={-1}
                className={btnClass}
                title="Code Block"
                pressed={state.isCodeBlock}
                disabled={!state.canCodeBlock}
                onPressedChange={state.toggleCodeBlock}
            >
                <CodeBlock className="size-4" />
            </Toggle>

            {!hideTable && (
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button
                            size="sm"
                            tabIndex={-1}
                            variant="ghost"
                            className={btnClass}
                            title="Table"
                        >
                            <TableIcon className="size-4" />
                        </Button>
                    </DropdownMenuTrigger>

                    <DropdownMenuContent>
                        <DropdownMenuItem disabled={!state.canInsertTable} onSelect={state.insertTable}>
                            <Plus />
                            Insert Table
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem disabled={!state.canAddColumnBefore} onSelect={state.addColumnBefore}>
                            <ColumnsPlusLeft />
                            Add Column Before
                        </DropdownMenuItem>
                        <DropdownMenuItem disabled={!state.canAddColumnAfter} onSelect={state.addColumnAfter}>
                            <ColumnsPlusRight />
                            Add Column After
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem disabled={!state.canAddRowBefore} onSelect={state.addRowBefore}>
                            <RowsPlusTop />
                            Add Row Before
                        </DropdownMenuItem>
                        <DropdownMenuItem disabled={!state.canAddRowAfter} onSelect={state.addRowAfter}>
                            <RowsPlusBottom />
                            Add Row After
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem disabled={!state.canDeleteColumn} onSelect={state.deleteColumn}>
                            <TrashSimple />
                            Delete Column
                        </DropdownMenuItem>
                        <DropdownMenuItem disabled={!state.canDeleteRow} onSelect={state.deleteRow}>
                            <TrashSimple />
                            Delete Row
                        </DropdownMenuItem>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem variant="destructive" disabled={!state.canDeleteTable} onSelect={state.deleteTable}>
                            <TrashSimple />
                            Delete Table
                        </DropdownMenuItem>
                    </DropdownMenuContent>
                </DropdownMenu>
            )}

            <Button
                size="sm"
                tabIndex={-1}
                variant="ghost"
                className={btnClass}
                title="New Line"
                onClick={state.setHardBreak}
            >
                <KeyReturn className="size-4" />
            </Button>

            <Button
                size="sm"
                tabIndex={-1}
                variant="ghost"
                className={btnClass}
                title="Separator"
                onClick={state.setHorizontalRule}
            >
                <Minus className="size-4" />
            </Button>

            {children}
        </div>
    );
}
