'use client';

import React, { useEffect, useState } from 'react';
import { useEditorStore } from '@/stores/editor-store';
import EditorHeader from './EditorHeader';
import EditorSidebar from './EditorSidebar';
import EditorPanels from './EditorPanels';
import { SaveProjectModal } from './SaveProjectModal';
import { ShareModal } from './ShareModal';
import { PreviewSettingsModal } from './PreviewSettingsModal';
import apiClient from '@/lib/api-client';
import { toast } from 'sonner';

import { useSearchParams } from 'next/navigation';
import { TEMPLATES } from './CreateSnippetModal';

interface SnippetEditorProps {
  userId: string;
  snippetId?: string; // if provided, load existing snippet
}

export default function SnippetEditor({ userId, snippetId, theme = 'light' }: SnippetEditorProps & { theme?: 'light' | 'dark' }) {
  const isSidebarOpen = useEditorStore(s => s.isSidebarOpen);
  const toggleSidebar = useEditorStore(s => s.toggleSidebar);
  const loadSnippet = useEditorStore(s => s.loadSnippet);
  const resetEditor = useEditorStore(s => s.resetEditor);
  const projectId = useEditorStore(s => s.projectId);

  const editorTheme = useEditorStore(s => s.editorTheme);
  const setEditorTheme = useEditorStore(s => s.setEditorTheme);
  const setPreviewTheme = useEditorStore(s => s.setPreviewTheme);

  const searchParams = useSearchParams();
  const categoryParam = searchParams.get('category');

  const files = useEditorStore(s => s.files);
  const title = useEditorStore(s => s.title);
  const description = useEditorStore(s => s.description);
  const category = useEditorStore(s => s.category);
  const tags = useEditorStore(s => s.tags);
  const isPublished = useEditorStore(s => s.isPublished);
  const publishedSlug = useEditorStore(s => s.publishedSlug);

  const [hasLoaded, setHasLoaded] = useState(false);

  useEffect(() => {
    if (theme) {
      setEditorTheme(theme);
      setPreviewTheme(theme);
    }
  }, [theme, setEditorTheme, setPreviewTheme]);

  const isDark = editorTheme === 'dark';

  // Automatically sync store state changes to draft localStorage
  useEffect(() => {
    if (!hasLoaded) return; // Do not overwrite draft on mount before rehydration completes!

    if (files && files.length > 0) {
      const draft = {
        projectId,
        title,
        description,
        category,
        tags,
        files,
        isPublished,
        slug: publishedSlug
      };
      localStorage.setItem('eduprova:editor:draft', JSON.stringify(draft));
    }
  }, [projectId, title, description, category, tags, files, isPublished, publishedSlug, hasLoaded]);

  useEffect(() => {
    let loadedFromDraft = false;
    const savedDraftStr = localStorage.getItem('eduprova:editor:draft');
    if (savedDraftStr) {
      try {
        const draft = JSON.parse(savedDraftStr);
        if (snippetId) {
          if (draft.projectId === snippetId && draft.files && draft.files.length > 0) {
            loadSnippet({
              id: draft.projectId,
              title: draft.title,
              description: draft.description || '',
              category: draft.category || 'web',
              tags: draft.tags || [],
              files: draft.files || [],
              isPublished: draft.isPublished || false,
              slug: draft.slug,
            });
            loadedFromDraft = true;
          }
        } else {
          if (draft.projectId === null && draft.category === categoryParam && draft.files && draft.files.length > 0) {
            loadSnippet({
              id: null as any,
              title: draft.title,
              description: draft.description || '',
              category: draft.category || 'web',
              tags: draft.tags || [],
              files: draft.files || [],
              isPublished: false,
            });
            loadedFromDraft = true;
          }
        }
      } catch (err) {
        console.error('Failed to parse draft from localStorage:', err);
      }
    }

    const finalizeInitialization = () => {
      setHasLoaded(true);
    };

    if (loadedFromDraft) {
      finalizeInitialization();
      return;
    }

    if (snippetId) {
      if (projectId !== snippetId) {
        const fetchSnippet = async () => {
          try {
            const res = await apiClient.get(`/snippets/${snippetId}`, {
              headers: { 'ngrok-skip-browser-warning': 'true' },
            });
            const s = res.data;
            loadSnippet({
              id: s._id,
              title: s.title,
              description: s.description || '',
              category: s.category || 'web',
              tags: s.tags || [],
              files: s.files || [],
              isPublished: s.isPublished || false,
              slug: s.slug,
            });
          } catch {
            toast.error('Failed to load snippet');
          } finally {
            finalizeInitialization();
          }
        };
        fetchSnippet();
      } else {
        finalizeInitialization();
      }
    } else {
      if (categoryParam) {
        const template = TEMPLATES.find(t => t.category === categoryParam);
        if (template) {
          loadSnippet({
            id: null as any,
            title: `New ${template.name}`,
            description: template.description,
            category: template.category,
            tags: [template.category],
            files: template.files,
            isPublished: false,
          });
        } else {
          resetEditor();
        }
      } else {
        resetEditor();
      }
      finalizeInitialization();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snippetId]);

  return (
    <div className={`flex flex-col h-full overflow-hidden ${isDark ? 'bg-[#1a1b26]' : 'bg-[#f8fafc]'}`}>
      <EditorHeader userId={userId} theme={editorTheme} />

      <div className="flex flex-1 overflow-hidden relative animate-fadeIn">
        {/* Mobile Drawer Sidebar (slides in from left) */}
        <div className={`fixed inset-0 z-[60] md:hidden transition-all duration-300 ${isSidebarOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
          }`}>
          {/* Dark Backdrop */}
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-xs transition-opacity duration-300"
            onClick={toggleSidebar}
          />
          {/* Drawer Panel */}
          <div className={`absolute top-0 bottom-0 left-0 w-64 max-w-[80vw] shadow-2xl transition-transform duration-300 transform ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'
            }`}>
            <EditorSidebar theme={editorTheme} isMobile={true} />
          </div>
        </div>

        {/* Desktop Sidebar (fixed panel) */}
        <div className="hidden md:block flex-shrink-0">
          {isSidebarOpen && <EditorSidebar theme={editorTheme} />}
        </div>

        {/* Main Editor Panels */}
        <div className="flex-1 overflow-hidden">
          <EditorPanels theme={editorTheme} userId={userId} />
        </div>
      </div>

      {/* Modals */}
      <SaveProjectModal userId={userId} theme={editorTheme} />
      <ShareModal userId={userId} theme={editorTheme} />
      <PreviewSettingsModal theme={editorTheme} />
    </div>
  );
}
