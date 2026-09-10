import { Mark, mergeAttributes, getMarkRange } from "@tiptap/core";

export interface GrammarError {
    message: string;
    replacements: string[];
    id: string;
}

export interface GrammarErrorAttributes {
    issues: GrammarError[];
}

// ...

export const GrammarErrorMark = Mark.create<GrammarErrorAttributes>({
    name: "grammarError",

    addAttributes() {
        return {
            issues: {
                default: null,
                parseHTML: (element) => {
                    const data = element.getAttribute("data-issues");
                    try {
                        return data ? JSON.parse(data) : [];
                    } catch (e) {
                        console.error("GrammarExtension: Failed to parse data-issues", e);
                        return [];
                    }
                },
                renderHTML: (attributes) => {
                    if (!attributes.issues || attributes.issues.length === 0) return {};
                    return {
                        "data-issues": JSON.stringify(attributes.issues),
                    };
                },
            },
        };
    },


    parseHTML() {
        return [
            {
                tag: "span[data-grammar-error]",
            },
        ];
    },

    renderHTML({ HTMLAttributes }) {
        return [
            "span",
            mergeAttributes(HTMLAttributes, {
                "data-grammar-error": "",
                class: "grammar-error decoration-red-500 decoration-wavy underline",
            }),
            0,
        ];
    },

    // @ts-ignore - The TipTap type matching with Partial<RawCommands> is extremely strict and fails on these custom closures.
    addCommands() {
        return {
            setGrammarError:
                (attributes: any) =>
                    ({ commands }: any) => {
                        return commands.setMark(this.name, attributes);
                    },
            unsetGrammarError:
                () =>
                    ({ commands }: any) => {
                        return commands.unsetMark(this.name);
                    },
            fixGrammarError:
                (errorId: any, replacement: any) =>
                    ({ tr, state, dispatch }: any) => {
                        const { selection } = state;
                        const { $from } = selection;
                        const range = getMarkRange($from, this.type);

                        if (range && dispatch) {
                            // Logic: If there are multiple errors, we need to handle "partial" fix?
                            // Actually, if we fix one error, we usually replace the text.
                            // Replacing the text invalidates the range and likely other errors on that range are no longer valid or need re-check.
                            // So replacing the text is the correct action.
                            // It effectively "resolves" all errors on that specific range by changing the content.
                            // The grammar check will re-run on change anyway.
                            tr.replaceWith(range.from, range.to, state.schema.text(replacement));
                            return true;
                        }
                        return false;
                    },
            ignoreGrammarError:
                (errorId: any) =>
                    ({ tr, state, dispatch }: any) => {
                        const { selection } = state;
                        const { $from } = selection;
                        const range = getMarkRange($from, this.type);

                        if (range && dispatch) {
                            // If we ignore one error, we should remove it from the list of issues.
                            // If it's the last error, remove the mark.
                            const attrs = (this.type as any).getState?.(state)?.find((m: any) => m.from === range.from)?.mark.attrs as GrammarErrorAttributes | undefined;

                            // TipTap doesn't expose mark state easily like this in addCommands without looking at doc.
                            // Let's look at the node at the position.
                            const node = state.doc.nodeAt(range.from);
                            const mark = node?.marks.find((m: any) => m.type.name === this.name);

                            if (mark) {
                                const currentIssues = mark.attrs.issues as GrammarError[];
                                const newIssues = currentIssues.filter(e => e.id !== errorId);

                                if (newIssues.length === 0) {
                                    tr.removeMark(range.from, range.to, this.type);
                                } else {
                                    tr.addMark(range.from, range.to, this.type.create({ issues: newIssues }));
                                }
                                return true;
                            }
                        }
                        return false;
                    },
        } as any;
    },
});
