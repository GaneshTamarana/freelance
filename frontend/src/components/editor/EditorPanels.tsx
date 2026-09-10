'use client';

import React, { useMemo, useEffect, useRef } from 'react';
import { Group as PanelGroup, Panel, Separator as PanelResizeHandle } from 'react-resizable-panels';
import { useEditorStore } from '@/stores/editor-store';
import EditorTabs from './EditorTabs';
import dynamic from 'next/dynamic';
import { activeEditorRef } from './SnippetMonacoEditor';

const SnippetMonacoEditor = dynamic(() => import('./SnippetMonacoEditor'), {
  ssr: false,
});
import axios from 'axios';
import { Terminal, Loader2, Play, AlertCircle, CheckCircle2, Smartphone, Tablet, Laptop, Monitor, Tv, Maximize2, GripVertical, ChevronDown, Globe, RotateCcw, Database } from 'lucide-react';
import apiClient from '@/lib/api-client';
import { toast } from 'sonner';

// Judge0 language IDs — same map used by practice.tsx (proven working)
const JUDGE0_LANG_MAP: Record<string, number> = {
  javascript: 63,
  typescript: 74,
  python: 71,
  java: 62,
  cpp: 54,
  c: 50,
  go: 60,
  rust: 73,
  ruby: 72,
  php: 68,
  swift: 83,
  kotlin: 78,
  sql: 82,
  csharp: 51,
  r: 80,
  scala: 81,
};

function isWebProject(files: { fileName: string }[]): boolean {
  return files.some(f => f.fileName.toLowerCase().endsWith('.html'));
}

function detectLanguage(files: { fileName: string; language: string }[]): string {
  if (files.length === 0) return 'javascript';
  const code = files.find(f =>
    !f.fileName.toLowerCase().endsWith('.html') &&
    !f.fileName.toLowerCase().endsWith('.css')
  );
  return code?.language || files[0].language;
}

// ─── SQL Formatting Helper ────────────────────────────────────────────────────
function formatSqlResult(data: any): string {
  if (!data) return '(No output)';
  const columns: string[] = data.columns || [];
  const rows: any[][] = data.rows || [];
  const tableName: string = data.tableName || 'Result';
  const tables: string[] = data.tables || [];

  if (columns.length === 0) {
    return `Query executed successfully. 0 rows returned.`;
  }

  // Calculate column widths
  const colWidths = columns.map(col => col.length);
  rows.forEach(row => {
    if (Array.isArray(row)) {
      row.forEach((val, colIdx) => {
        if (colIdx < colWidths.length) {
          const valStr = val === null ? 'NULL' : String(val);
          if (valStr.length > colWidths[colIdx]) {
            colWidths[colIdx] = valStr.length;
          }
        }
      });
    }
  });

  // Build the horizontal separator
  const separator = '+' + colWidths.map(w => '-'.repeat(w + 2)).join('+') + '+';

  // Build header row
  const header = '|' + columns.map((col, idx) => ` ${col.padEnd(colWidths[idx])} `).join('|') + '|';

  // Build data rows
  const dataRows = rows.map(row => {
    if (!Array.isArray(row)) return '';
    return '|' + columns.map((_, idx) => {
      const val = row[idx];
      const valStr = val === null || val === undefined ? 'NULL' : String(val);
      return ` ${valStr.padEnd(colWidths[idx])} `;
    }).join('|') + '|';
  }).filter(Boolean);

  let output = `Table: ${tableName}\n`;
  output += separator + '\n';
  output += header + '\n';
  output += separator + '\n';
  if (dataRows.length === 0) {
    const emptyMsg = 'No rows returned';
    const totalWidth = colWidths.reduce((a, b) => a + b, 0) + (columns.length - 1) * 3 + 2;
    output += `| ${emptyMsg.padEnd(totalWidth)} |\n`;
  } else {
    output += dataRows.join('\n') + '\n';
  }
  output += separator + '\n';
  output += `Count: ${rows.length} row(s) returned.\n`;

  if (tables && tables.length > 0) {
    output += `\nAvailable tables: ${tables.join(', ')}`;
  }

  return output;
}

// ─── Terminal Output Panel ────────────────────────────────────────────────────

function TerminalPanel({ theme = 'light', userId }: { theme?: 'light' | 'dark'; userId?: string }) {
  const executionOutput = useEditorStore(s => s.executionOutput);
  const isExecuting = useEditorStore(s => s.isExecuting);
  const previewFiles = useEditorStore(s => s.previewFiles);
  const previewKey = useEditorStore(s => s.previewKey);
  const setExecutionOutput = useEditorStore(s => s.setExecutionOutput);
  const setIsExecuting = useEditorStore(s => s.setIsExecuting);
  const outputRef = useRef<HTMLDivElement>(null);

  const projectId = useEditorStore(s => s.projectId);
  const isPublished = useEditorStore(s => s.isPublished);
  const setIsPublished = useEditorStore(s => s.setIsPublished);
  const [isPublishing, setIsPublishing] = React.useState(false);

  const [dbTables, setDbTables] = React.useState<Record<string, { columns: { name: string; type: string }[]; rows: any[][] }>>({});
  const [activeTab, setActiveTab] = React.useState<string>('');

  const isDark = theme === 'dark';
  const prevKeyRef = useRef(-1);

  const language = detectLanguage(previewFiles);

  // Sync schema-state on component mount or project load
  useEffect(() => {
    if (language?.toLowerCase() === 'sql') {
      const fetchState = async () => {
        try {
          const res = await apiClient.get(`/snippets/sql-state?playgroundId=${projectId || 'unsaved'}`);
          if (res.data && res.data.tables) {
            setDbTables(res.data.tables);
            const tableNames = Object.keys(res.data.tables);
            if (tableNames.length > 0) {
              setActiveTab(tableNames[0]);
            }
          }
        } catch (err) {
          console.error('Failed to fetch SQL state:', err);
        }
      };
      fetchState();
    } else {
      setDbTables({});
      setActiveTab('');
    }
  }, [projectId, language]);

  // Run Judge0 or NestJS SQL when previewKey changes (Run button click)
  useEffect(() => {
    if (previewKey === 0) return; // initial mount, don't auto-run
    if (previewKey === prevKeyRef.current) return;
    prevKeyRef.current = previewKey;

    const sourceCode = activeEditorRef.current
      ? activeEditorRef.current.getValue()
      : previewFiles.map(f => f.code).join('\n');
    if (!sourceCode.trim()) {
      setExecutionOutput('// No code to execute.');
      return;
    }

    const run = async () => {
      setIsExecuting(true);
      try {
        if (language?.toLowerCase() === 'sql') {
          console.log('Query being sent:', sourceCode);
          // SQL execution via our custom NestJS backend
          const res = await apiClient.post('/snippets/run-sql', { 
            query: sourceCode,
            playgroundId: projectId || 'unsaved'
          });
          
          if (res.data.tables) {
            setDbTables(res.data.tables);
            const currentTables = Object.keys(res.data.tables);
            if (currentTables.length > 0 && (!activeTab || !currentTables.includes(activeTab))) {
              setActiveTab(currentTables[0]);
            }
          }

          if (res.data.lastQueryOutput) {
            const formatted = formatSqlResult(res.data.lastQueryOutput);
            setExecutionOutput(formatted);
          }
        } else {
          const languageId = JUDGE0_LANG_MAP[language?.toLowerCase()] || 63;
          // Direct call to Judge0
          const res = await axios.post(
            'https://ce.judge0.com/submissions?base64_encoded=false&wait=true',
            { source_code: sourceCode, language_id: languageId, stdin: '' }
          );

          const { stdout, stderr, compile_output, message } = res.data;
          let output = '';

          if (compile_output) output += `[Compile Error]\n${compile_output}\n`;
          if (stderr) output += `[Runtime Error]\n${stderr}\n`;
          if (stdout) output += stdout;
          if (!output.trim()) {
            output = message ? `[Status] ${message}` : '(No output)';
          }

          setExecutionOutput(output.trimEnd());
        }
      } catch (err: any) {
        const msg = err?.response?.data?.message || err?.message || 'Execution failed';
        setExecutionOutput(`[Error] ${msg}`);
      } finally {
        setIsExecuting(false);
      }
    };

    run();
  }, [previewKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // Auto-scroll to bottom on new output
  useEffect(() => {
    if (outputRef.current) {
      outputRef.current.scrollTop = outputRef.current.scrollHeight;
    }
  }, [executionOutput]);

  const isError = executionOutput
    ? (executionOutput.startsWith('[Compile Error]') || executionOutput.startsWith('[Runtime Error]') || executionOutput.startsWith('[Error]'))
    : false;

  const handlePublishToggle = async () => {
    if (!projectId) {
      toast.error('Please save your snippet first before publishing.');
      return;
    }
    if (!userId) {
      toast.error('User session not found.');
      return;
    }

    setIsPublishing(true);
    const action = isPublished ? 'unpublish' : 'publish';
    try {
      const res = await apiClient.put(`/snippets/${projectId}/${action}`, { userId });
      setIsPublished(res.data.isPublished, res.data.slug);
      toast.success(`Snippet ${action}ed successfully!`);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || `Failed to ${action} snippet.`);
    } finally {
      setIsPublishing(false);
    }
  };

  const handleReset = async () => {
    if (language?.toLowerCase() === 'sql') {
      try {
        const res = await apiClient.post('/snippets/reset-sql', {
          playgroundId: projectId || 'unsaved'
        });
        if (res.data && res.data.tables) {
          setDbTables(res.data.tables);
          const currentTables = Object.keys(res.data.tables);
          if (currentTables.length > 0) {
            setActiveTab(currentTables[0]);
          } else {
            setActiveTab('');
          }
        }
        toast.success('Database tables reset successfully.');
      } catch (err: any) {
        console.error('Failed to reset SQL database:', err);
      }
    }
    setExecutionOutput(null);
  };

  const tableNames = Object.keys(dbTables);

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Terminal header bar */}
      <div className={`flex items-center gap-2 px-4 h-9 flex-shrink-0 border-b ${isDark ? 'bg-[#13141f] border-[#2a2b3d]' : 'bg-slate-50 border-slate-200'}`}>
        <Terminal size={13} className={isDark ? 'text-[#565f89]' : 'text-slate-400'} />
        <span className={`text-[10px] font-medium uppercase tracking-wider ${isDark ? 'text-[#3b4261]' : 'text-slate-400'}`}>
          Output
        </span>
        {isExecuting && (
          <span className={`flex items-center gap-1.5 text-[10px] ${isDark ? 'text-[#565f89]' : 'text-slate-400'} ml-2`}>
            <Loader2 size={11} className="animate-spin" />
            Running…
          </span>
        )}
        {!isExecuting && executionOutput !== null && (
          <span className={`flex items-center gap-1.5 text-[10px] font-medium ${isError ? 'text-red-500' : (isDark ? 'text-green-400' : 'text-green-600')} ml-2`}>
            {isError
              ? <AlertCircle size={11} />
              : <CheckCircle2 size={11} />
            }
            {isError ? 'Failed' : 'Done'}
          </span>
        )}

        {/* Publish / Reset Actions */}
        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={handlePublishToggle}
            disabled={isPublishing}
            className={`flex items-center gap-1 px-2 py-0.5 rounded text-[9px] font-semibold transition-all border ${!projectId
                ? 'opacity-40 cursor-not-allowed bg-slate-100 border-slate-200 text-slate-400'
                : isPublished
                  ? (isDark ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20' : 'bg-emerald-50 border-emerald-250 text-emerald-600 hover:bg-emerald-100')
                  : (isDark ? 'bg-[#1f2335] border-[#2a2b3d] text-slate-400 hover:bg-[#292e42]' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50')
              }`}
            title={!projectId ? 'Save snippet to enable publishing' : isPublished ? 'Unpublish snippet' : 'Publish snippet'}
          >
            <Globe size={10} />
            <span>{isPublishing ? 'Updating…' : isPublished ? 'Live' : 'Publish'}</span>
          </button>

          <button
            onClick={handleReset}
            className={`flex items-center gap-1 px-2 py-0.5 rounded text-[9px] font-semibold transition-all border ${isDark
                ? 'bg-[#1f2335] border-[#2a2b3d] text-slate-400 hover:bg-[#292e42]'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            title="Clear output"
          >
            <RotateCcw size={10} />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Pinned Active Tables View (SQL only) */}
      {language?.toLowerCase() === 'sql' && tableNames.length > 0 && (
        <div className={`border-b ${isDark ? 'border-[#2a2b3d] bg-[#1a1b26]' : 'border-slate-200 bg-slate-50'} p-3 shrink-0 flex flex-col gap-2`}>
          <div className="flex items-center justify-between">
            <span className={`text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-blue-400' : 'text-blue-600'} flex items-center gap-1.5`}>
              <Database size={11} />
              Active Database Tables
            </span>
          </div>
          {/* Tabs header */}
          <div className="flex flex-wrap gap-1.5 max-h-[70px] overflow-y-auto">
            {tableNames.map((name) => (
              <button
                key={name}
                onClick={() => setActiveTab(name)}
                className={`px-3 py-1 text-xs font-semibold rounded-lg border transition-all ${
                  activeTab === name
                    ? (isDark ? 'bg-blue-600/20 border-blue-500/50 text-blue-300' : 'bg-blue-50 border-blue-200 text-blue-600')
                    : (isDark ? 'bg-[#13141f] border-[#2a2b3d] text-slate-400 hover:text-slate-200' : 'bg-white border-slate-200 text-slate-500 hover:text-slate-800')
                }`}
              >
                {name} ({dbTables[name].rows.length})
              </button>
            ))}
          </div>

          {/* Table Data Grid */}
          {activeTab && dbTables[activeTab] && (
            <div className={`border rounded-xl overflow-hidden max-h-[140px] overflow-auto ${isDark ? 'border-[#2a2b3d] bg-[#13141f]' : 'border-slate-200 bg-white'} no-scrollbar`}>
              <table className="w-full border-collapse text-left text-xs font-sans">
                <thead>
                  <tr className={`border-b ${isDark ? 'border-[#2a2b3d] bg-[#1c1d2e]' : 'border-slate-200 bg-slate-100'}`}>
                    {dbTables[activeTab].columns.map((col: any) => (
                      <th key={col.name} className={`p-2 font-bold ${isDark ? 'text-[#c0caf5]' : 'text-slate-700'}`}>
                        {col.name} <span className="text-[9px] font-mono opacity-50 font-normal">({col.type})</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {dbTables[activeTab].rows.length === 0 ? (
                    <tr>
                      <td colSpan={dbTables[activeTab].columns.length} className="p-3 text-center text-slate-400">
                        No rows in table
                      </td>
                    </tr>
                  ) : (
                    dbTables[activeTab].rows.map((row: any[], rIdx: number) => (
                      <tr key={rIdx} className={`border-b ${isDark ? 'border-[#2a2b3d]/50 hover:bg-[#1a1b26]' : 'border-slate-100 hover:bg-slate-50'} last:border-b-0`}>
                        {row.map((val, cIdx) => (
                          <td key={cIdx} className={`p-2 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                            {val === null || val === undefined ? 'NULL' : String(val)}
                          </td>
                        ))}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Output console log area */}
      <div
        ref={outputRef}
        className={`flex-1 overflow-y-auto p-5 font-mono text-[12.5px] leading-relaxed ${isDark ? 'bg-[#0d0e16] text-[#a9b1d6]' : 'bg-white text-slate-700'}`}
        data-lenis-prevent
      >
        {isExecuting ? (
          <div className={`flex items-center gap-2 ${isDark ? 'text-[#565f89]' : 'text-slate-400'}`}>
            <Loader2 size={14} className="animate-spin" />
            <span>Executing code…</span>
          </div>
        ) : (executionOutput === null && Object.keys(dbTables).length === 0) ? (
          <div className={`flex flex-col items-center justify-center h-full text-center gap-3 ${isDark ? 'text-slate-600' : 'text-slate-300'}`}>
            <Play size={24} strokeWidth={1.5} />
            <p className="text-[11px]">Click <span className={`font-semibold ${isDark ? 'text-slate-400' : 'text-slate-400'}`}>▶ Run</span> to execute your code</p>
          </div>
        ) : (
          <pre
            className={`whitespace-pre-wrap break-words ${isError ? (isDark ? 'text-red-400' : 'text-red-500') : (isDark ? '' : 'text-slate-700')}`}
          >
            {executionOutput}
          </pre>
        )}
      </div>
    </div>
  );
}

// ─── Web Live Preview (iframe) ────────────────────────────────────────────────

function LivePreview({ theme = 'light', userId }: { theme?: 'light' | 'dark'; userId?: string }) {
  const previewFiles = useEditorStore(s => s.previewFiles);
  const previewKey = useEditorStore(s => s.previewKey);
  const previewWidth = useEditorStore(s => s.previewWidth);
  const previewHeight = useEditorStore(s => s.previewHeight);
  const devicePreset = useEditorStore(s => s.devicePreset);
  const consoleView = useEditorStore(s => s.consoleView);
  const inspectMode = useEditorStore(s => s.inspectMode);
  const previewTheme = useEditorStore(s => s.previewTheme);

  // Store actions for resizing
  const setPreviewWidth = useEditorStore(s => s.setPreviewWidth);
  const setPreviewHeight = useEditorStore(s => s.setPreviewHeight);
  const setDevicePreset = useEditorStore(s => s.setDevicePreset);

  const projectId = useEditorStore(s => s.projectId);
  const isPublished = useEditorStore(s => s.isPublished);
  const setIsPublished = useEditorStore(s => s.setIsPublished);
  const [isPublishing, setIsPublishing] = React.useState(false);
  const [isPreviewCleared, setIsPreviewCleared] = React.useState(false);

  const isDark = theme === 'dark';
  const isPreviewDark = previewTheme === 'dark';

  const [consoleLogs, setConsoleLogs] = React.useState<{ method: string; text: string }[]>([]);

  useEffect(() => {
    setIsPreviewCleared(false);
  }, [previewKey]);

  const handlePublishToggle = async () => {
    if (!projectId) {
      toast.error('Please save your snippet first before publishing.');
      return;
    }
    if (!userId) {
      toast.error('User session not found.');
      return;
    }

    setIsPublishing(true);
    const action = isPublished ? 'unpublish' : 'publish';
    try {
      const res = await apiClient.put(`/snippets/${projectId}/${action}`, { userId });
      setIsPublished(res.data.isPublished, res.data.slug);
      toast.success(`Snippet ${action}ed successfully!`);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || `Failed to ${action} snippet.`);
    } finally {
      setIsPublishing(false);
    }
  };

  const handleReset = () => {
    setConsoleLogs([]);
    setIsPreviewCleared(true);
  };

  // Panning State & Refs
  const containerRef = useRef<HTMLDivElement>(null);
  const [isPanning, setIsPanning] = React.useState(false);

  const startPan = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    // Do not initiate pan if clicking on device frame, buttons, or custom handles
    if (target.closest('.device-frame') || target.closest('button')) {
      return;
    }
    // Only drag on left mouse click
    if (e.button !== 0) return;

    e.preventDefault();
    setIsPanning(true);

    const container = containerRef.current;
    if (!container) return;

    const startX = e.clientX;
    const startY = e.clientY;
    const startScrollLeft = container.scrollLeft;
    const startScrollTop = container.scrollTop;

    const doPan = (moveEvent: MouseEvent) => {
      const deltaX = moveEvent.clientX - startX;
      const deltaY = moveEvent.clientY - startY;

      container.scrollLeft = startScrollLeft - deltaX;
      container.scrollTop = startScrollTop - deltaY;
    };

    const stopPan = () => {
      setIsPanning(false);
      window.removeEventListener('mousemove', doPan);
      window.removeEventListener('mouseup', stopPan);
    };

    window.addEventListener('mousemove', doPan);
    window.addEventListener('mouseup', stopPan);
  };

  useEffect(() => {
    const handleMessage = (e: MessageEvent) => {
      if (e.data && e.data.type === 'CONSOLE_LOG') {
        const text = e.data.arguments.join(' ');
        setConsoleLogs(prev => [...prev, { method: e.data.method, text }]);
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  useEffect(() => {
    setConsoleLogs([]);
  }, [previewKey]);

  const [dragDirection, setDragDirection] = React.useState<'width' | 'height' | 'both' | null>(null);
  const isDragging = dragDirection !== null;

  const startResize = (e: React.MouseEvent, direction: 'width' | 'height' | 'both') => {
    e.preventDefault();
    setDragDirection(direction);
    const startWidth = previewWidth;
    const startHeight = previewHeight;
    const startX = e.clientX;
    const startY = e.clientY;

    if (devicePreset !== 'custom') {
      setDevicePreset('custom');
    }

    const doDrag = (moveEvent: MouseEvent) => {
      const container = containerRef.current;
      if (!container) return;

      if (direction === 'width' || direction === 'both') {
        const deltaX = moveEvent.clientX - startX;
        const isOverflowingX = container.scrollWidth > container.clientWidth;
        const multiplierX = isOverflowingX ? 1 : 2;
        const newWidth = Math.max(320, Math.min(1920, startWidth + deltaX * multiplierX));
        setPreviewWidth(newWidth);
      }
      if (direction === 'height' || direction === 'both') {
        const deltaY = moveEvent.clientY - startY;
        const isOverflowingY = container.scrollHeight > container.clientHeight;
        const multiplierY = isOverflowingY ? 1 : 2;
        const newHeight = Math.max(200, Math.min(1080, startHeight + deltaY * multiplierY));
        setPreviewHeight(newHeight);
      }
    };

    const stopDrag = () => {
      setDragDirection(null);
      window.removeEventListener('mousemove', doDrag);
      window.removeEventListener('mouseup', stopDrag);
    };

    window.addEventListener('mousemove', doDrag);
    window.addEventListener('mouseup', stopDrag);
  };

  const srcDoc = useMemo(() => {
    let html = previewFiles.find(f => f.fileName.toLowerCase().endsWith('.html'))?.code || '';
    const css = previewFiles.filter(f => f.fileName.toLowerCase().endsWith('.css')).map(f => f.code).join('\n');
    const js = previewFiles.filter(f => /\.(js|jsx|ts|tsx)$/.test(f.fileName.toLowerCase())).map(f => f.code).join('\n');
    const isReact = previewFiles.some(f => /\.(jsx|tsx)$/.test(f.fileName.toLowerCase()));

    const placeholderBg = isPreviewDark ? '#1a1b26' : '#ffffff';
    const placeholderColor = isPreviewDark ? '#737aa2' : '#94a3b8';

    if (isPreviewCleared || (!html && !css && !js)) {
      return `<html><body style="display:flex;align-items:center;justify-content:center;height:100vh;margin:0;background:${placeholderBg};color:${placeholderColor};font-family:sans-serif;font-size:14px;">${isPreviewCleared ? 'Preview cleared. Click Run to render.' : 'Preview will appear here'}</body></html>`;
    }

    // Clean HTML to remove <link> and <script> tags targeting files that are already bundled in the workspace
    previewFiles.forEach(file => {
      const fileName = file.fileName;
      const escapedName = fileName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

      if (fileName.toLowerCase().endsWith('.css')) {
        const linkRegex = new RegExp(`<link\\s+[^>]*?href=["'](?:\\.?/)?${escapedName}["'][^>]*?>`, 'gi');
        html = html.replace(linkRegex, '');
      } else if (/\.(js|jsx|ts|tsx)$/.test(fileName.toLowerCase())) {
        const compiledName = fileName.replace(/\.(ts|tsx|jsx)$/, '.js');
        const escapedCompiledName = compiledName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const scriptRegex = new RegExp(`<script\\s+[^>]*?src=["'](?:\\.?/)?(?:${escapedName}|${escapedCompiledName})["'][^>]*?>(\\s*</script>)?`, 'gi');
        html = html.replace(scriptRegex, '');
      }
    });

    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <script>
    // Suppress tailwind warning and send warning logs
    const ow = console.warn;
    console.warn = function(...a) {
      if (a[0] && typeof a[0]==='string' && a[0].includes('cdn.tailwindcss.com should not be used in production')) return;
      ow.apply(console, a);
      window.parent.postMessage({ type: 'CONSOLE_LOG', method: 'warn', arguments: a.map(x => String(x)) }, '*');
    };

    // Capture log, error, info
    const ol = console.log;
    console.log = function(...a) {
      ol.apply(console, a);
      window.parent.postMessage({ type: 'CONSOLE_LOG', method: 'log', arguments: a.map(x => String(x)) }, '*');
    };
    const oe = console.error;
    console.error = function(...a) {
      oe.apply(console, a);
      window.parent.postMessage({ type: 'CONSOLE_LOG', method: 'error', arguments: a.map(x => String(x)) }, '*');
    };
    const oi = console.info;
    console.info = function(...a) {
      oi.apply(console, a);
      window.parent.postMessage({ type: 'CONSOLE_LOG', method: 'info', arguments: a.map(x => String(x)) }, '*');
    };

    // Catch unhandled errors
    window.addEventListener('error', (e) => {
      window.parent.postMessage({ type: 'CONSOLE_LOG', method: 'error', arguments: [e.message] }, '*');
    });
  </script>
  ${isReact ? `
  <script src="https://unpkg.com/react@18/umd/react.development.js"></script>
  <script src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"></script>
  <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
  ` : ''}
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: sans-serif; background-color: ${isPreviewDark ? '#1a1b26' : '#ffffff'}; color: ${isPreviewDark ? '#c0caf5' : '#0f172a'}; }
    ${css}
  </style>
  ${inspectMode ? `
  <script>
    (document.ready || function(f) { document.addEventListener('DOMContentLoaded', f); })(function() {
      let activeEl = null;
      const overlay = document.createElement('div');
      overlay.style.position = 'fixed';
      overlay.style.pointerEvents = 'none';
      overlay.style.border = '2px solid #3b82f6';
      overlay.style.backgroundColor = 'rgba(59, 130, 246, 0.1)';
      overlay.style.zIndex = '999999';
      overlay.style.transition = 'all 0.05s ease';
      overlay.style.display = 'none';
      document.body.appendChild(overlay);

      const tooltip = document.createElement('div');
      tooltip.style.position = 'fixed';
      tooltip.style.pointerEvents = 'none';
      tooltip.style.backgroundColor = '#1e293b';
      tooltip.style.color = '#ffffff';
      tooltip.style.padding = '4px 8px';
      tooltip.style.borderRadius = '4px';
      tooltip.style.fontSize = '10px';
      tooltip.style.fontFamily = 'monospace';
      tooltip.style.zIndex = '1000000';
      tooltip.style.display = 'none';
      tooltip.style.whiteSpace = 'nowrap';
      document.body.appendChild(tooltip);

      document.body.addEventListener('mousemove', (e) => {
        const el = e.target;
        if (!el || el === document.body || el === document.documentElement || el === overlay || el === tooltip) {
          overlay.style.display = 'none';
          tooltip.style.display = 'none';
          return;
        }
        activeEl = el;
        const rect = el.getBoundingClientRect();
        overlay.style.left = rect.left + 'px';
        overlay.style.top = rect.top + 'px';
        overlay.style.width = rect.width + 'px';
        overlay.style.height = rect.height + 'px';
        overlay.style.display = 'block';

        let name = el.tagName.toLowerCase();
        if (el.id) name += '#' + el.id;
        if (el.className && typeof el.className === 'string') {
          const classes = el.className.split(/\\s+/).filter(Boolean).slice(0, 3).join('.');
          if (classes) name += '.' + classes;
        }
        tooltip.innerHTML = '<strong>' + name + '</strong> | ' + Math.round(rect.width) + 'x' + Math.round(rect.height);
        
        // Position tooltip
        let tTop = rect.top - 24;
        if (tTop < 5) tTop = rect.bottom + 5;
        let tLeft = rect.left;
        if (tLeft + 150 > window.innerWidth) tLeft = window.innerWidth - 160;
        tooltip.style.left = Math.max(5, tLeft) + 'px';
        tooltip.style.top = tTop + 'px';
        tooltip.style.display = 'block';
      });

      document.body.addEventListener('mouseleave', () => {
        overlay.style.display = 'none';
        tooltip.style.display = 'none';
      });

      document.body.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (activeEl) {
          console.log('Inspected:', activeEl.tagName.toLowerCase(), {
            id: activeEl.id,
            classes: activeEl.className,
            width: activeEl.offsetWidth,
            height: activeEl.offsetHeight
          });
        }
      }, true);
    });
  </script>
  ` : ''}
</head>
<body>
  ${html || '<div id="root"></div>'}
  <script type="${isReact ? 'text/babel' : 'text/javascript'}">
    try {
      ${js}
    } catch(err) {
      document.body.innerHTML += '<pre style="color:red;padding:16px;background:${isPreviewDark ? '#1a1b26' : '#ffffff'};margin:0;font-size:12px;">' + err.message + '</pre>';
    }
  </script>
</body>
</html>`;
  }, [previewFiles, previewKey, isPreviewDark, inspectMode, isPreviewCleared]);

  const PRESET_ICONS: Record<string, React.ReactNode> = {
    mobile: <Smartphone size={12} />,
    small: <Smartphone size={10} />,
    tablet: <Tablet size={12} />,
    laptop: <Laptop size={12} />,
    desktop: <Monitor size={12} />,
    large: <Tv size={12} />,
    custom: <Maximize2 size={12} />
  };

  const PRESET_LABELS: Record<string, string> = {
    mobile: 'Mobile Device',
    small: 'Small Phone',
    tablet: 'Tablet',
    laptop: 'Laptop Screen',
    desktop: 'Desktop Monitor',
    large: 'Large Screen Display',
    custom: 'Custom Viewport'
  };

  const isPhone = devicePreset === 'mobile' || devicePreset === 'small';
  const isTablet = devicePreset === 'tablet';
  const isDesktopPreset = devicePreset === 'desktop' || devicePreset === 'large';
  const isLaptop = devicePreset === 'laptop';

  const getBlockerCursor = () => {
    if (isPanning) return 'cursor-grabbing';
    if (dragDirection === 'width') return 'cursor-col-resize';
    if (dragDirection === 'height') return 'cursor-row-resize';
    if (dragDirection === 'both') return 'cursor-se-resize';
    return '';
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      {/* Preview header bar */}
      <div className={`flex items-center px-4 h-9 flex-shrink-0 border-b ${isDark ? 'bg-[#13141f] border-[#2a2b3d]' : 'bg-slate-50 border-slate-200'}`}>
        <span className={`text-[10px] font-medium uppercase tracking-wider ${isDark ? 'text-[#3b4261]' : 'text-slate-400'}`}>Preview</span>

        {/* Publish / Reset Actions */}
        <div className="ml-auto flex items-center gap-2">
          <button
            onClick={handlePublishToggle}
            disabled={isPublishing}
            className={`flex items-center gap-1 px-2 py-0.5 rounded text-[9px] font-semibold transition-all border ${!projectId
                ? 'opacity-40 cursor-not-allowed bg-slate-100 border-slate-200 text-slate-400'
                : isPublished
                  ? (isDark ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400 hover:bg-emerald-500/20' : 'bg-emerald-50 border-emerald-250 text-emerald-600 hover:bg-emerald-100')
                  : (isDark ? 'bg-[#1f2335] border-[#2a2b3d] text-slate-400 hover:bg-[#292e42]' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50')
              }`}
            title={!projectId ? 'Save snippet to enable publishing' : isPublished ? 'Unpublish snippet' : 'Publish snippet'}
          >
            <Globe size={10} />
            <span>{isPublishing ? 'Updating…' : isPublished ? 'Live' : 'Publish'}</span>
          </button>

          <button
            onClick={handleReset}
            className={`flex items-center gap-1 px-2 py-0.5 rounded text-[9px] font-semibold transition-all border ${isDark
                ? 'bg-[#1f2335] border-[#2a2b3d] text-slate-400 hover:bg-[#292e42]'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            title="Clear console and preview output"
          >
            <RotateCcw size={10} />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Preview Sandbox Area */}
      <div
        ref={containerRef}
        onMouseDown={startPan}
        className={`flex-1 overflow-auto flex flex-col p-6 ${isDark ? 'bg-[#0d0e16]' : 'bg-slate-100'} ${isPanning ? 'cursor-grabbing' : 'cursor-grab'} relative`}
        data-lenis-prevent
      >
        {/* Blocker overlay during panning/dragging to prevent iframes from swallowing mousemove events */}
        {(isPanning || isDragging) && (
          <div className={`absolute inset-0 bg-transparent z-50 pointer-events-auto ${getBlockerCursor()}`} />
        )}

        {/* Live Preview Device Frames */}
        {devicePreset === 'full' ? (
          <div className="w-full h-full bg-white relative">
            <iframe
              key={previewKey}
              srcDoc={srcDoc}
              title="Live Preview"
              className="w-full h-full border-none"
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
            />
          </div>
        ) : (
          <div className="min-w-max min-h-max m-auto flex flex-col items-center justify-center p-4">
            {/* Device Resolution Details Header */}
            {devicePreset !== 'full' && (
              <div className="mb-4 flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-4 py-1.5 rounded-full shadow-sm animate-fadeIn select-none">
                {PRESET_ICONS[devicePreset] || <Maximize2 size={12} />}
                <span className="capitalize">{PRESET_LABELS[devicePreset] || 'Custom Size'}</span>
                <span className="text-slate-300 dark:text-slate-700">•</span>
                <span className="font-mono text-[11px] text-blue-600 dark:text-blue-400">{previewWidth}px × {previewHeight}px</span>
              </div>
            )}

            {isPhone ? (
              /* Phone Frame Mockup */
              <div
                style={{ width: `${previewWidth}px`, height: `${previewHeight}px` }}
                className="device-frame relative shadow-2xl transition-all duration-200 border-[12px] border-slate-950 dark:border-slate-800 rounded-[36px] bg-slate-950 dark:bg-slate-800 overflow-hidden flex flex-col"
              >
                {/* Top Speaker/Camera Notch */}
                <div className="absolute top-0 left-1/2 -translate-x-1/2 w-28 h-5 bg-slate-950 dark:bg-slate-800 rounded-b-xl z-20 flex items-center justify-center">
                  <div className="w-10 h-1 bg-slate-800 dark:bg-slate-700 rounded-full mb-1"></div>
                  <div className="w-1.5 h-1.5 bg-slate-850 dark:bg-slate-755 rounded-full mb-1 ml-2"></div>
                </div>

                {/* Webview Area */}
                <div className="flex-1 w-full h-full bg-white rounded-[24px] overflow-hidden">
                  <iframe
                    key={previewKey}
                    srcDoc={srcDoc}
                    title="Live Preview"
                    className="w-full h-full border-none"
                    sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
                  />
                </div>

                {/* Bottom Home Indicator */}
                <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-20 h-1 bg-slate-800 dark:bg-slate-700 rounded-full z-20 opacity-40"></div>
              </div>
            ) : isTablet ? (
              /* Tablet Frame Mockup */
              <div
                style={{ width: `${previewWidth}px`, height: `${previewHeight}px` }}
                className="device-frame relative shadow-2xl transition-all duration-200 border-[16px] border-slate-950 dark:border-slate-800 rounded-[28px] bg-slate-950 dark:bg-slate-800 overflow-hidden flex flex-col"
              >
                {/* Top Camera Dot */}
                <div className="absolute top-1.5 left-1/2 -translate-x-1/2 w-2.5 h-2.5 bg-slate-850 dark:bg-slate-750 rounded-full z-20"></div>

                {/* Webview Area */}
                <div className="flex-1 w-full h-full bg-white rounded-[12px] overflow-hidden">
                  <iframe
                    key={previewKey}
                    srcDoc={srcDoc}
                    title="Live Preview"
                    className="w-full h-full border-none"
                    sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
                  />
                </div>
              </div>
            ) : isDesktopPreset ? (
              /* Desktop Stand + Bezel Mockup */
              <div className="device-frame flex flex-col items-center select-none">
                <div
                  style={{ width: `${previewWidth}px`, height: `${previewHeight}px` }}
                  className="relative shadow-2xl transition-all duration-200 border-[10px] border-slate-950 dark:border-slate-800 rounded-xl bg-white overflow-hidden"
                >
                  <iframe
                    key={previewKey}
                    srcDoc={srcDoc}
                    title="Live Preview"
                    className="w-full h-full border-none"
                    sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
                  />
                </div>

                {/* Stand Base */}
                <div className="flex flex-col items-center select-none pointer-events-none -mt-0.5">
                  <div className="w-12 h-10 bg-slate-350 dark:bg-slate-700 border-x border-slate-400/10 shadow-inner"></div>
                  <div className="w-32 h-2.5 bg-slate-450 dark:bg-slate-800 rounded-t-lg shadow-md"></div>
                </div>
              </div>
            ) : isLaptop ? (
              /* Laptop Screen Mockup */
              <div className="device-frame flex flex-col items-center select-none">
                <div
                  style={{ width: `${previewWidth}px`, height: `${previewHeight}px` }}
                  className="relative shadow-2xl transition-all duration-200 border-[8px] border-slate-950 dark:border-slate-800 rounded-t-xl bg-white overflow-hidden"
                >
                  <iframe
                    key={previewKey}
                    srcDoc={srcDoc}
                    title="Live Preview"
                    className="w-full h-full border-none"
                    sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
                  />
                </div>
                {/* Laptop Bottom Base Case */}
                <div className="w-[calc(100%+40px)] h-3 bg-slate-300 dark:bg-slate-700 border-t border-slate-400/20 rounded-b-xl shadow-lg relative flex items-center justify-center">
                  <div className="w-16 h-1 bg-slate-450 dark:bg-slate-800 rounded-full mb-1"></div>
                </div>
              </div>
            ) : (
              /* Custom Viewport (Plain card style resizable with drag handles) */
              <div
                style={{ width: `${previewWidth}px`, height: `${previewHeight}px` }}
                className={`device-frame relative shadow-xl border border-slate-350 dark:border-slate-700 rounded-xl bg-white ${isDragging ? 'transition-none' : 'transition-all duration-205'}`}
              >
                {/* Blocker overlay during drag to prevent iframe from swallowing mousemove events */}
                {(isDragging || isPanning) && (
                  <div className="absolute inset-0 bg-transparent z-50 cursor-pointer pointer-events-auto" />
                )}

                {/* Inner web view */}
                <div className="w-full h-full overflow-hidden rounded-xl bg-white">
                  <iframe
                    key={previewKey}
                    srcDoc={srcDoc}
                    title="Live Preview"
                    className="w-full h-full border-none"
                    sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
                  />
                </div>

                {/* Right drag handle */}
                <div
                  onMouseDown={(e) => startResize(e, 'width')}
                  className="absolute top-0 -right-1 w-2.5 h-full cursor-col-resize hover:bg-blue-500/10 active:bg-blue-500/20 z-40 flex items-center justify-center select-none group"
                >
                  <div className="w-1 h-8 rounded-full bg-slate-300 dark:bg-slate-600 group-hover:bg-blue-500 transition-colors opacity-80 shadow-xs"></div>
                </div>

                {/* Bottom drag handle */}
                <div
                  onMouseDown={(e) => startResize(e, 'height')}
                  className="absolute -bottom-1 left-0 w-full h-2.5 cursor-row-resize hover:bg-blue-500/10 active:bg-blue-500/20 z-40 flex items-center justify-center select-none group"
                >
                  <div className="w-8 h-1 rounded-full bg-slate-300 dark:bg-slate-600 group-hover:bg-blue-500 transition-colors opacity-80 shadow-xs"></div>
                </div>

                {/* Bottom-Right corner drag handle */}
                <div
                  onMouseDown={(e) => startResize(e, 'both')}
                  className="absolute -bottom-1 -right-1 w-4 h-4 cursor-se-resize z-50 flex items-end justify-end select-none group"
                >
                  <div className="w-3 h-3 border-r-2 border-b-2 border-slate-400 dark:border-slate-500 group-hover:border-blue-500 mr-1 mb-1 opacity-70"></div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Embedded Console Log View */}
      {consoleView && (
        <div className={`h-40 border-t flex flex-col font-mono text-[11px] overflow-hidden ${isDark ? 'bg-[#0d0e16] border-[#2a2b3d] text-[#a9b1d6]' : 'bg-slate-50 border-slate-200 text-slate-700'}`}>
          <div className={`flex items-center justify-between px-3 py-1.5 border-b ${isDark ? 'bg-[#13141f] border-[#2a2b3d]' : 'bg-slate-100 border-slate-200'}`}>
            <span className="font-semibold uppercase tracking-wider text-[9px] text-slate-400">Console Logs</span>
            <button onClick={() => setConsoleLogs([])} className="text-[9px] px-1.5 py-0.5 rounded hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors">Clear</button>
          </div>
          <div className="flex-1 p-3 overflow-y-auto space-y-1 select-text" data-lenis-prevent>
            {consoleLogs.length === 0 ? (
              <span className="text-slate-400 italic">Console is empty.</span>
            ) : (
              consoleLogs.map((log, idx) => (
                <div key={idx} className={`leading-normal ${log.method === 'error' ? 'text-red-500' :
                    log.method === 'warn' ? 'text-amber-500' :
                      log.method === 'info' ? 'text-blue-500' : ''
                  }`}>
                  <span className="text-slate-400 select-none mr-1.5">[{log.method.toUpperCase()}]</span>
                  <span>{log.text}</span>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Smart right panel: picks iframe vs terminal ──────────────────────────────

function RightPanel({ theme = 'light', userId }: { theme?: 'light' | 'dark'; userId?: string }) {
  const previewFiles = useEditorStore(s => s.previewFiles);
  const web = isWebProject(previewFiles);
  return web
    ? <LivePreview theme={theme} userId={userId} />
    : <TerminalPanel theme={theme} userId={userId} />;
}

// ─── Main EditorPanels ────────────────────────────────────────────────────────

export default function EditorPanels({ theme = 'light', forceMobileView, userId }: { theme?: 'light' | 'dark'; forceMobileView?: 'code' | 'preview'; userId?: string }) {
  const previewLayout = useEditorStore(s => s.previewLayout);
  const splitDirection = useEditorStore(s => s.splitDirection);
  const files = useEditorStore(s => s.files);
  const activeFileIndex = useEditorStore(s => s.activeFileIndex);
  const activeFile = files[activeFileIndex] ?? null;

  const isDark = theme === 'dark';

  const [isMobile, setIsMobile] = React.useState(false);
  React.useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const codePanel = (
    <div className="flex flex-col h-full overflow-hidden">
      <EditorTabs theme={theme} />
      <div className="flex-1 overflow-hidden">
        {activeFile ? (
          <SnippetMonacoEditor
            key={activeFile.id}
            fileId={activeFile.id}
            language={activeFile.language}
            value={activeFile.code}
            theme={theme}
          />
        ) : (
          <div className={`h-full flex items-center justify-center text-sm ${isDark ? 'text-[#565f89]' : 'text-slate-400 bg-white'}`}>
            No file selected
          </div>
        )}
      </div>
    </div>
  );

  if (forceMobileView === 'code') {
    return <div className="h-full overflow-hidden">{codePanel}</div>;
  }

  if (forceMobileView === 'preview') {
    return <div className="h-full overflow-hidden"><RightPanel theme={theme} userId={userId} /></div>;
  }

  if (previewLayout === 'code') {
    return <div className="h-full overflow-hidden">{codePanel}</div>;
  }

  if (previewLayout === 'preview') {
    return <div className="h-full overflow-hidden"><RightPanel theme={theme} userId={userId} /></div>;
  }

  const isHorizontal = splitDirection === 'horizontal' && !isMobile;

  return (
    <PanelGroup
      orientation={isHorizontal ? 'horizontal' : 'vertical'}
      className="h-full"
    >
      <Panel defaultSize={55} minSize={25}>
        <div className="h-full overflow-hidden">{codePanel}</div>
      </Panel>
      <PanelResizeHandle
        className={`
          ${isHorizontal ? 'w-1 cursor-col-resize' : 'h-1 cursor-row-resize'}
          transition-colors duration-150 flex-shrink-0
          ${isDark ? 'bg-[#2a2b3d] hover:bg-[#7c3aed] active:bg-[#7c3aed]' : 'bg-slate-200 hover:bg-blue-600 active:bg-blue-600'}
        `}
      />
      <Panel defaultSize={45} minSize={20}>
        <div className="h-full overflow-hidden"><RightPanel theme={theme} userId={userId} /></div>
      </Panel>
    </PanelGroup>
  );
}
