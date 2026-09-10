'use client';

import React, { useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import {
  Play,
  Save,
  Share2,
  Settings2,
  Code2,
  Eye,
  Columns2,
  PanelLeftOpen,
  PanelLeftClose,
  Globe,
  Clock,
  ChevronLeft,
  AlertTriangle,
} from 'lucide-react';
import { useEditorStore } from '@/stores/editor-store';

interface EditorHeaderProps {
  userId: string;
}

export default function EditorHeader({ userId, theme = 'light' }: EditorHeaderProps & { theme?: 'light' | 'dark' }) {
  const title = useEditorStore(s => s.title);
  const isPublished = useEditorStore(s => s.isPublished);
  const isSaving = useEditorStore(s => s.isSaving);
  const lastSaved = useEditorStore(s => s.lastSaved);
  const previewLayout = useEditorStore(s => s.previewLayout);
  const isSidebarOpen = useEditorStore(s => s.isSidebarOpen);

  const files = useEditorStore(s => s.files);
  const originalFilesCode = useEditorStore(s => s.originalFilesCode);

  const runPreview = useEditorStore(s => s.runPreview);
  const setPreviewLayout = useEditorStore(s => s.setPreviewLayout);
  const toggleSidebar = useEditorStore(s => s.toggleSidebar);
  const openSaveModal = useEditorStore(s => s.openSaveModal);
  const openShareModal = useEditorStore(s => s.openShareModal);
  const openPreviewSettings = useEditorStore(s => s.openPreviewSettings);

  const isDark = theme === 'dark';
  const router = useRouter();
  const [showConfirmBack, setShowConfirmBack] = useState(false);
  const guardPushedRef = useRef(false);

  const isDirty = JSON.stringify(files) !== originalFilesCode;

  // Intercept browser back button when there are unsaved changes
  useEffect(() => {
    if (isDirty && !guardPushedRef.current) {
      // Push a dummy history entry so we can catch the back button press
      window.history.pushState({ editorGuard: true }, '');
      guardPushedRef.current = true;
    }

    const handlePopState = () => {
      if (isDirty) {
        // Re-push the guard state to cancel the browser back navigation
        window.history.pushState({ editorGuard: true }, '');
        setShowConfirmBack(true);
      } else {
        guardPushedRef.current = false;
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [isDirty]);

  const handleBackClick = (e: React.MouseEvent) => {
    e.preventDefault();
    if (isDirty) {
      setShowConfirmBack(true);
    } else {
      router.push('/dashboard/snippets');
    }
  };

  const handleDiscardAndExit = () => {
    localStorage.removeItem('eduprova:editor:draft');
    guardPushedRef.current = false;
    router.push('/dashboard/snippets');
  };

  const formatSaved = (date: Date) => {
    const diff = Math.round((Date.now() - date.getTime()) / 1000);
    if (diff < 60) return 'just now';
    if (diff < 3600) return `${Math.round(diff / 60)}m ago`;
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <header className={`flex items-center h-12 px-3 gap-2 flex-shrink-0 border-b transition-colors duration-300 ${isDark ? 'bg-[#13141f] border-[#2a2b3d]' : 'bg-white border-slate-200'}`}>
      {/* Sidebar toggle */}
      <button
        onClick={toggleSidebar}
        className={`w-7 h-7 flex items-center justify-center rounded-md transition-colors ${isDark ? 'text-[#565f89] hover:text-[#c0caf5] hover:bg-[#292e42]' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'}`}
        title={isSidebarOpen ? 'Hide sidebar' : 'Show sidebar'}
      >
        {isSidebarOpen ? <PanelLeftClose size={15} /> : <PanelLeftOpen size={15} />}
      </button>

      {/* Back to Vault Link */}
      <button
        onClick={handleBackClick}
        className={`flex items-center gap-1 transition-colors mr-2 border px-2 py-1 rounded-md ${isDark ? 'text-[#565f89] border-[#2a2b3d] hover:text-[#c0caf5] hover:bg-[#292e42]' : 'text-slate-500 border-slate-200 hover:text-slate-900 hover:bg-slate-50'}`}
        title="Back to Code Vault"
      >
        <ChevronLeft size={14} />
        <span className="text-xs font-semibold hidden sm:inline">Vault</span>
      </button>

      {/* Logo + title */}
      <div className="flex items-center gap-2 mr-2">
        <div className="w-6 h-6 rounded-md bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center flex-shrink-0">
          <Code2 size={13} className="text-white" />
        </div>
        <span className={`text-sm font-semibold max-w-[180px] truncate hidden sm:block ${isDark ? 'text-[#c0caf5]' : 'text-slate-800'}`}>{title || 'Untitled'}</span>
      </div>

      {/* Published badge */}
      {isPublished && (
        <span className={`hidden sm:flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full ${isDark ? 'text-green-400 bg-green-400/10 border border-green-400/20' : 'text-green-600 bg-green-50 border border-green-200'}`}>
          <Globe size={9} /> Public
        </span>
      )}

      {/* Saved status */}
      {lastSaved && (
        <span className={`hidden md:flex items-center gap-1 text-[10px] ${isDark ? 'text-[#3b4261]' : 'text-slate-400'}`}>
          <Clock size={9} /> {formatSaved(lastSaved)}
        </span>
      )}

      {isSaving && (
        <span className="text-[10px] text-[#565f89] animate-pulse hidden sm:block">Saving…</span>
      )}

      {/* Spacer */}
      <div className="flex-1" />

      {/* Layout switcher */}
      <div className={`hidden sm:flex items-center gap-0.5 rounded-lg p-0.5 border ${isDark ? 'bg-[#1f2335] border-[#2a2b3d]' : 'bg-slate-100 border-slate-200'}`}>
        {([
          { value: 'code', icon: <Code2 size={13} />, title: 'Code only' },
          { value: 'split', icon: <Columns2 size={13} />, title: 'Split view' },
          { value: 'preview', icon: <Eye size={13} />, title: 'Preview only' },
        ] as const).map(opt => (
          <button
            key={opt.value}
            onClick={() => setPreviewLayout(opt.value)}
            title={opt.title}
            className={`
              w-7 h-6 flex items-center justify-center rounded-md transition-all duration-150
              ${previewLayout === opt.value
                ? (isDark ? 'bg-[#7c3aed] text-white shadow-sm' : 'bg-blue-600 text-white shadow-sm')
                : (isDark ? 'text-[#565f89] hover:text-[#a9b1d6]' : 'text-slate-500 hover:text-slate-800')
              }
            `}
          >
            {opt.icon}
          </button>
        ))}
      </div>

      {/* Mobile Preview/Output Toggle Option */}
      <button
        onClick={() => setPreviewLayout(previewLayout === 'split' ? 'code' : 'split')}
        className={`sm:hidden flex items-center justify-center w-7 h-7 rounded-md border transition-colors flex-shrink-0 ${previewLayout === 'split'
          ? (isDark ? 'bg-[#7c3aed]/20 border-[#7c3aed]/40 text-[#c0caf5]' : 'bg-blue-50 border-blue-200 text-blue-600')
          : (isDark ? 'text-[#565f89] border-[#2a2b3d] hover:bg-[#292e42]' : 'text-slate-500 border-slate-200 hover:bg-slate-50')
          }`}
        title="Toggle Preview Output"
      >
        <Eye size={14} />
      </button>

      {/* Action buttons */}
      <button
        onClick={openPreviewSettings}
        className={`w-7 h-7 flex items-center justify-center rounded-md transition-colors ${isDark ? 'text-[#565f89] hover:text-[#c0caf5] hover:bg-[#292e42]' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'}`}
        title="Preview settings"
      >
        <Settings2 size={14} />
      </button>

      <button
        onClick={runPreview}
        className={`flex items-center gap-1.5 h-7 px-2.5 sm:px-3 rounded-md border text-xs font-semibold transition-colors ${isDark ? 'bg-[#1f6feb]/20 border-[#1f6feb]/30 text-[#58a6ff] hover:bg-[#1f6feb]/30' : 'bg-blue-50 border-blue-200 text-blue-600 hover:bg-blue-100'}`}
        title="Run preview"
      >
        <Play size={11} fill="currentColor" />
        <span className="hidden sm:inline">Run</span>
      </button>

      <button
        onClick={openSaveModal}
        className={`flex items-center gap-1.5 h-7 px-2.5 sm:px-3 rounded-md text-xs font-semibold transition-colors border ${isDark ? 'bg-[#292e42] border-[#2a2b3d] text-[#a9b1d6] hover:bg-[#3b4261]' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`}
        title="Save snippet"
      >
        <Save size={11} />
        <span className="hidden sm:inline">Save</span>
      </button>

      <button
        onClick={openShareModal}
        className="flex items-center gap-1.5 h-7 px-2.5 sm:px-3 rounded-md bg-gradient-to-r from-blue-600 to-indigo-600 text-white text-xs font-semibold hover:from-blue-700 hover:to-indigo-750 transition-all shadow-md shadow-blue-500/10"
        title="Share snippet"
      >
        <Share2 size={11} />
        <span className="hidden sm:inline">Share</span>
      </button>

      {showConfirmBack && typeof document !== 'undefined' && createPortal(
        <div className="fixed inset-0 z-[9999] flex items-center justify-center">
          <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={() => setShowConfirmBack(false)} />
          <div className={`relative border rounded-2xl shadow-2xl w-full max-w-sm mx-4 p-6 z-10 transition-all ${isDark ? 'bg-[#1a1b26] border-[#2a2b3d]' : 'bg-white border-slate-200'
            }`}>
            <div className="flex items-start gap-3 mb-4">
              <div className="p-2 bg-amber-50 dark:bg-amber-500/10 rounded-xl text-amber-500 flex-shrink-0">
                <AlertTriangle size={20} />
              </div>
              <div>
                <h3 className={`text-sm font-bold ${isDark ? 'text-[#c0caf5]' : 'text-slate-800'}`}>Unsaved Changes</h3>
                <p className={`text-xs mt-1 leading-relaxed ${isDark ? 'text-[#565f89]' : 'text-slate-500'}`}>
                  You have unsaved changes in this snippet. Leaving will discard all changes made in this session.
                </p>
              </div>
            </div>
            <div className="flex gap-3 justify-end mt-6">
              <button
                onClick={() => setShowConfirmBack(false)}
                className={`px-4 py-2 rounded-xl border text-xs font-semibold transition-colors ${isDark
                    ? 'border-[#2a2b3d] text-[#565f89] hover:border-[#3b4261] hover:text-[#a9b1d6]'
                    : 'border-slate-250 text-slate-500 hover:border-slate-350 hover:bg-slate-50'
                  }`}
              >
                Keep Editing
              </button>
              <button
                onClick={handleDiscardAndExit}
                className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-semibold shadow-md shadow-red-500/10 transition-all"
              >
                Discard & Exit
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </header>
  );
}
