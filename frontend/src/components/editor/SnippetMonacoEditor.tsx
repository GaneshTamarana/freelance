'use client';

import React, { useRef, useEffect } from 'react';
import MonacoEditor from '@monaco-editor/react';
import { useEditorStore } from '@/stores/editor-store';

export const activeEditorRef = { current: null as any };

interface SnippetMonacoEditorProps {
  fileId: string;
  language: string;
  value: string;
}

export default function SnippetMonacoEditor({ fileId, language, value, theme = 'light' }: SnippetMonacoEditorProps & { theme?: 'light' | 'dark' }) {
  const updateFileCode = useEditorStore(s => s.updateFileCode);
  const editorRef = useRef<any>(null);

  useEffect(() => {
    return () => {
      if (activeEditorRef.current === editorRef.current) {
        activeEditorRef.current = null;
      }
    };
  }, []);

  const handleEditorDidMount = (editor: any, monaco: any) => {
    editorRef.current = editor;
    activeEditorRef.current = editor;

    monaco.editor.defineTheme('eduprova-light', {
      base: 'vs',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '008000', fontStyle: 'italic' },
        { token: 'keyword', foreground: '0000FF', fontStyle: 'bold' },
        { token: 'string', foreground: 'A31515' },
        { token: 'number', foreground: '098658' },
        { token: 'type', foreground: '267F99' },
        { token: 'function', foreground: '795E26' },
        { token: 'variable', foreground: '001080' },
      ],
      colors: {
        'editor.background': '#ffffff',
        'editor.foreground': '#0f172a',
        'editorLineNumber.foreground': '#94a3b8',
        'editorLineNumber.activeForeground': '#475569',
        'editor.selectionBackground': '#cbd5e1',
        'editor.lineHighlightBackground': '#f8fafc',
        'editorCursor.foreground': '#0f172a',
        'editorWhitespace.foreground': '#e2e8f0',
        'editorIndentGuide.background': '#e2e8f0',
        'editorIndentGuide.activeBackground': '#cbd5e1',
        'scrollbarSlider.background': '#e2e8f088',
        'scrollbarSlider.hoverBackground': '#cbd5e188',
        'scrollbarSlider.activeBackground': '#94a3b8',
      },
    });

    monaco.editor.defineTheme('eduprova-dark', {
      base: 'vs-dark',
      inherit: true,
      rules: [
        { token: 'comment', foreground: '6A9955', fontStyle: 'italic' },
        { token: 'keyword', foreground: '569CD6' },
        { token: 'string', foreground: 'CE9178' },
        { token: 'number', foreground: 'B5CEA8' },
        { token: 'type', foreground: '4EC9B0' },
        { token: 'function', foreground: 'DCDCAA' },
        { token: 'variable', foreground: '9CDCFE' },
      ],
      colors: {
        'editor.background': '#1a1b26',
        'editor.foreground': '#c0caf5',
        'editorLineNumber.foreground': '#3b4261',
        'editorLineNumber.activeForeground': '#737aa2',
        'editor.selectionBackground': '#283457',
        'editor.lineHighlightBackground': '#1f2335',
        'editorCursor.foreground': '#c0caf5',
        'editorWhitespace.foreground': '#3b4261',
        'editorIndentGuide.background': '#292e42',
        'editorIndentGuide.activeBackground': '#3b4261',
        'editor.selectionHighlightBackground': '#1f3351',
        'scrollbarSlider.background': '#292e4266',
        'scrollbarSlider.hoverBackground': '#3b426188',
        'scrollbarSlider.activeBackground': '#4a518a',
      },
    });

    monaco.editor.setTheme(theme === 'light' ? 'eduprova-light' : 'eduprova-dark');
  };

  return (
    <MonacoEditor
      height="100%"
      language={language}
      value={value}
      theme={theme === 'light' ? 'eduprova-light' : 'eduprova-dark'}
      onChange={(val) => updateFileCode(fileId, val ?? '')}
      onMount={handleEditorDidMount}
      options={{
        minimap: { enabled: false },
        fontSize: 14,
        lineHeight: 22,
        fontFamily: '"Fira Code", "Cascadia Code", "JetBrains Mono", monospace',
        fontLigatures: true,
        padding: { top: 16, bottom: 16 },
        scrollBeyondLastLine: false,
        smoothScrolling: true,
        cursorBlinking: 'phase',
        cursorSmoothCaretAnimation: 'on',
        bracketPairColorization: { enabled: true },
        formatOnPaste: true,
        formatOnType: false,
        tabSize: 2,
        wordWrap: 'on',
        renderLineHighlight: 'gutter',
        contextmenu: true,
        quickSuggestions: true,
        suggestOnTriggerCharacters: true,
        acceptSuggestionOnEnter: 'smart',
        scrollbar: {
          vertical: 'auto',
          horizontal: 'auto',
          verticalScrollbarSize: 8,
          horizontalScrollbarSize: 8,
        },
      }}
    />
  );
}
