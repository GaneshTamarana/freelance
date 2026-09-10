import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';

export interface EditorFile {
  id: string;
  fileName: string;
  code: string;
  language: string;
}

export interface EditorProject {
  _id: string;
  title: string;
  description: string;
  category: string;
  language: string; // primary language of the project
  files: EditorFile[];
  tags: string[];
  isPublished?: boolean;
  slug?: string;
}

export type PreviewLayout = 'split' | 'code' | 'preview';
export type SplitDirection = 'horizontal' | 'vertical';

interface EditorState {
  // Unified project object (used by EditorSidebar / original editor)
  currentProject: EditorProject | null;
  activeFileIndex: number;

  // New-style flat fields (kept in sync with currentProject)
  projectId: string | null;
  title: string;
  description: string;
  category: string;
  tags: string[];
  files: EditorFile[];
  activeFileId: string | null;

  // Preview snapshot (only updated on Run)
  previewFiles: EditorFile[];

  // Execution output (Judge0 / compiled languages)
  executionOutput: string | null;
  isExecuting: boolean;

  // UI state
  previewLayout: PreviewLayout;
  splitDirection: SplitDirection;
  isRunning: boolean;
  previewKey: number;
  isSidebarOpen: boolean;

  // Modal state
  isSaveModalOpen: boolean;
  isShareModalOpen: boolean;
  isPreviewSettingsOpen: boolean;

  // Preview settings state
  inspectMode: boolean;
  consoleView: boolean;
  editorTheme: 'light' | 'dark';
  previewTheme: 'light' | 'dark';
  devicePreset: string;
  previewWidth: number;
  previewHeight: number;

  // Save state
  isSaving: boolean;
  lastSaved: Date | null;
  isPublished: boolean;
  publishedSlug: string | null;
  originalFilesCode: string;
}

interface EditorActions {
  // ── Flat file management (used by EditorTabs / EditorPanels) ──────────────
  addFile: (fileName: string, language?: string) => void;
  removeFile: (idOrIndex: string | number) => void;
  setActiveFile: (id: string) => void;
  updateFileCode: (id: string, code: string) => void;
  updateFileName: (id: string, name: string) => void;
  reorderFiles: (fromIndex: number, toIndex: number) => void;

  // ── Index-based actions (used by EditorSidebar) ───────────────────────────
  setActiveFileIndex: (index: number) => void;
  openFile: (fileName: string) => void;

  // ── Project object actions (used by original SnippetEditor) ───────────────
  setCurrentProject: (project: EditorProject | null) => void;
  updateSavedSnippet: (id: string, updates: Partial<EditorProject>) => void;

  // ── Project meta ──────────────────────────────────────────────────────────
  setTitle: (title: string) => void;
  setDescription: (description: string) => void;
  setCategory: (category: string) => void;
  setTags: (tags: string[]) => void;

  // ── UI ────────────────────────────────────────────────────────────────────
  setPreviewLayout: (layout: PreviewLayout) => void;
  setSplitDirection: (dir: SplitDirection) => void;
  runPreview: () => void;
  setExecutionOutput: (output: string | null) => void;
  setIsExecuting: (v: boolean) => void;
  toggleSidebar: () => void;

  // ── Modals ────────────────────────────────────────────────────────────────
  openSaveModal: () => void;
  closeSaveModal: () => void;
  openShareModal: () => void;
  closeShareModal: () => void;
  openPreviewSettings: () => void;
  closePreviewSettings: () => void;

  setInspectMode: (v: boolean) => void;
  setConsoleView: (v: boolean) => void;
  setEditorTheme: (theme: 'light' | 'dark') => void;
  setPreviewTheme: (theme: 'light' | 'dark') => void;
  setDevicePreset: (preset: string) => void;
  setPreviewWidth: (w: number) => void;
  setPreviewHeight: (h: number) => void;
  resetPreviewSettings: () => void;

  // ── Save / publish ────────────────────────────────────────────────────────
  setSaving: (saving: boolean) => void;
  setLastSaved: (date: Date) => void;
  setIsPublished: (v: boolean, slug?: string) => void;

  // ── Load / reset ──────────────────────────────────────────────────────────
  loadSnippet: (data: {
    id: string;
    title: string;
    description: string;
    category: string;
    tags: string[];
    files: EditorFile[];
    isPublished: boolean;
    slug?: string;
  }) => void;
  resetEditor: () => void;
}

const LANGUAGE_MAP: Record<string, string> = {
  html: 'html', css: 'css',
  js: 'javascript', jsx: 'javascript',
  ts: 'typescript', tsx: 'typescript',
  py: 'python', java: 'java', php: 'php',
  cpp: 'cpp', hpp: 'cpp', h: 'cpp', c: 'cpp',
  sql: 'sql', json: 'json', md: 'markdown',
  rs: 'rust', go: 'go', rb: 'ruby',
  swift: 'swift', kt: 'kotlin',
};

export function getLanguageFromFileName(fileName: string): string {
  const ext = fileName.split('.').pop()?.toLowerCase() || '';
  return LANGUAGE_MAP[ext] || 'plaintext';
}

/** Detect the primary language of a project from its files */
function detectPrimaryLanguage(files: EditorFile[]): string {
  if (files.some(f => /\.(jsx|tsx)$/.test(f.fileName))) return 'react';
  if (files.some(f => f.fileName.toLowerCase().endsWith('.html'))) return 'html';
  if (files.some(f => f.fileName.toLowerCase().endsWith('.py'))) return 'python';
  if (files.some(f => f.fileName.toLowerCase().endsWith('.java'))) return 'java';
  if (files.some(f => /\.(cpp|hpp|h|c)$/.test(f.fileName))) return 'cpp';
  if (files.some(f => f.fileName.toLowerCase().endsWith('.php'))) return 'php';
  if (files.some(f => f.fileName.toLowerCase().endsWith('.sql'))) return 'sql';
  if (files.some(f => /\.(ts|tsx)$/.test(f.fileName))) return 'typescript';
  if (files.some(f => /\.(js|jsx)$/.test(f.fileName))) return 'javascript';
  return 'javascript';
}

/** Build a currentProject object from flat fields */
function buildProject(state: Partial<EditorState>): EditorProject {
  return {
    _id: state.projectId || '',
    title: state.title || 'Untitled Snippet',
    description: state.description || '',
    category: state.category || 'web',
    language: detectPrimaryLanguage(state.files || []),
    files: state.files || [],
    tags: state.tags || [],
    isPublished: state.isPublished || false,
    slug: state.publishedSlug || undefined,
  };
}

const defaultFiles: EditorFile[] = [
  {
    id: uuidv4(), fileName: 'index.html', language: 'html',
    code: `<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8" />\n  <meta name="viewport" content="width=device-width, initial-scale=1.0" />\n  <title>My Snippet</title>\n  <link rel="stylesheet" href="style.css" />\n</head>\n<body>\n  <h1>Hello, World!</h1>\n  <script src="script.js"></script>\n</body>\n</html>`,
  },
  {
    id: uuidv4(), fileName: 'style.css', language: 'css',
    code: `body {\n  font-family: sans-serif;\n  background: #f0f4ff;\n  display: flex;\n  justify-content: center;\n  align-items: center;\n  min-height: 100vh;\n  margin: 0;\n}\n\nh1 {\n  color: #4f46e5;\n  font-size: 2.5rem;\n}`,
  },
  {
    id: uuidv4(), fileName: 'script.js', language: 'javascript',
    code: `console.log("Hello from script.js!");`,
  },
];

const initialState: EditorState = {
  currentProject: null, // will be set after init
  activeFileIndex: 0,
  projectId: null,
  title: 'Untitled Snippet',
  description: '',
  category: 'web',
  tags: [],
  files: defaultFiles,
  activeFileId: defaultFiles[0].id,
  previewFiles: defaultFiles,
  executionOutput: null,
  isExecuting: false,
  previewLayout: 'split',
  splitDirection: 'horizontal',
  isRunning: false,
  previewKey: 0,
  isSidebarOpen: true,
  isSaveModalOpen: false,
  isShareModalOpen: false,
  isPreviewSettingsOpen: false,
  inspectMode: false,
  consoleView: true,
  editorTheme: 'light',
  previewTheme: 'light',
  devicePreset: 'full',
  previewWidth: 1200,
  previewHeight: 800,
  isSaving: false,
  lastSaved: null,
  isPublished: false,
  publishedSlug: null,
  originalFilesCode: JSON.stringify(defaultFiles),
};

// Helper: sync currentProject whenever files/meta change
function withProjectSync(
  updates: Partial<EditorState>,
  currentState: EditorState
): Partial<EditorState> {
  const merged = { ...currentState, ...updates };
  return {
    ...updates,
    currentProject: buildProject(merged),
  };
}

export const useEditorStore = create<EditorState & EditorActions>((set, get) => {
  const initialWithProject: EditorState = {
    ...initialState,
    currentProject: buildProject(initialState),
  };

  return {
    ...initialWithProject,

    // ── Flat file management ────────────────────────────────────────────────
    addFile: (fileName, language) => {
      const lang = language || getLanguageFromFileName(fileName);
      const newFile: EditorFile = { id: uuidv4(), fileName, code: '', language: lang };
      set(s => {
        const files = [...s.files, newFile];
        const activeFileIndex = files.length - 1;
        return withProjectSync({ files, activeFileId: newFile.id, activeFileIndex }, s) as any;
      });
    },

    removeFile: (idOrIndex) => {
      const { files, activeFileId, activeFileIndex } = get();
      if (files.length <= 1) return;
      let newFiles: EditorFile[];
      if (typeof idOrIndex === 'number') {
        newFiles = files.filter((_, i) => i !== idOrIndex);
        const newIndex = Math.min(activeFileIndex, newFiles.length - 1);
        set(s => withProjectSync({ files: newFiles, activeFileIndex: newIndex, activeFileId: newFiles[newIndex]?.id ?? null }, s) as any);
      } else {
        newFiles = files.filter(f => f.id !== idOrIndex);
        const newActiveId = activeFileId === idOrIndex ? newFiles[0]?.id ?? null : activeFileId;
        const newIndex = newFiles.findIndex(f => f.id === newActiveId);
        set(s => withProjectSync({ files: newFiles, activeFileId: newActiveId, activeFileIndex: Math.max(0, newIndex) }, s) as any);
      }
    },

    setActiveFile: (id) => {
      const index = get().files.findIndex(f => f.id === id);
      set(s => withProjectSync({ activeFileId: id, activeFileIndex: Math.max(0, index) }, s) as any);
    },

    updateFileCode: (id, code) =>
      set(s => {
        const files = s.files.map(f => f.id === id ? { ...f, code } : f);
        return withProjectSync({ files }, s) as any;
      }),

    updateFileName: (id, name) =>
      set(s => {
        const files = s.files.map(f =>
          f.id === id ? { ...f, fileName: name, language: getLanguageFromFileName(name) } : f
        );
        return withProjectSync({ files }, s) as any;
      }),

    reorderFiles: (fromIndex, toIndex) => {
      const files = [...get().files];
      const [moved] = files.splice(fromIndex, 1);
      files.splice(toIndex, 0, moved);
      set(s => withProjectSync({ files }, s) as any);
    },

    // ── Index-based (EditorSidebar) ─────────────────────────────────────────
    setActiveFileIndex: (activeFileIndex) => {
      const file = get().files[activeFileIndex];
      set(s => withProjectSync({ activeFileIndex, activeFileId: file?.id ?? null }, s) as any);
    },

    openFile: (fileName) => {
      const { files } = get();
      const index = files.findIndex(f => f.fileName === fileName);
      if (index !== -1) {
        set(s => withProjectSync({ activeFileIndex: index, activeFileId: files[index].id }, s) as any);
      }
    },

    // ── Project object ──────────────────────────────────────────────────────
    setCurrentProject: (currentProject) => {
      if (!currentProject) { set({ currentProject: null }); return; }
      const sanitizedFiles = (currentProject.files || []).map(f => ({
        ...f,
        id: f.id || (f as any)._id || uuidv4(),
      }));
      set(s => ({
        currentProject: { ...currentProject, files: sanitizedFiles },
        projectId: currentProject._id || null,
        title: currentProject.title,
        description: currentProject.description || '',
        category: currentProject.category || 'web',
        tags: currentProject.tags || [],
        files: sanitizedFiles,
        activeFileId: sanitizedFiles[0]?.id ?? null,
        activeFileIndex: 0,
        isPublished: currentProject.isPublished || false,
        publishedSlug: currentProject.slug ?? null,
      }));
    },

    updateSavedSnippet: (id, updates) => {
      const { currentProject } = get();
      if (!currentProject || currentProject._id !== id) return;
      const updated = { ...currentProject, ...updates };
      set(s => ({ currentProject: updated, ...withProjectSync({ isPublished: updated.isPublished, publishedSlug: updated.slug ?? null }, s) }));
    },

    // ── Meta ────────────────────────────────────────────────────────────────
    setTitle: (title) => set(s => withProjectSync({ title }, s) as any),
    setDescription: (description) => set(s => withProjectSync({ description }, s) as any),
    setCategory: (category) => set(s => withProjectSync({ category }, s) as any),
    setTags: (tags) => set(s => withProjectSync({ tags }, s) as any),

    // ── UI ──────────────────────────────────────────────────────────────────
    setPreviewLayout: (previewLayout) => set({ previewLayout }),
    setSplitDirection: (splitDirection) => set({ splitDirection }),
    runPreview: () => {
      // Snapshot current files so preview only updates on Run
      set(s => ({ previewFiles: s.files, previewKey: s.previewKey + 1, isRunning: true, executionOutput: null }));
      setTimeout(() => set({ isRunning: false }), 500);
    },
    setExecutionOutput: (executionOutput) => set({ executionOutput, isExecuting: false }),
    setIsExecuting: (isExecuting) => set({ isExecuting }),
    toggleSidebar: () => set(s => ({ isSidebarOpen: !s.isSidebarOpen })),

    // ── Modals ──────────────────────────────────────────────────────────────
    openSaveModal: () => set({ isSaveModalOpen: true }),
    closeSaveModal: () => set({ isSaveModalOpen: false }),
    openShareModal: () => set({ isShareModalOpen: true }),
    closeShareModal: () => set({ isShareModalOpen: false }),
    openPreviewSettings: () => set({ isPreviewSettingsOpen: true }),
    closePreviewSettings: () => set({ isPreviewSettingsOpen: false }),

    setInspectMode: (inspectMode) => set({ inspectMode }),
    setConsoleView: (consoleView) => set({ consoleView }),
    setEditorTheme: (editorTheme) => set({ editorTheme }),
    setPreviewTheme: (previewTheme) => set({ previewTheme }),
    setDevicePreset: (devicePreset) => {
      const presets: Record<string, { width: number; height: number }> = {
        mobile: { width: 375, height: 667 },
        small: { width: 320, height: 568 },
        tablet: { width: 768, height: 1024 },
        laptop: { width: 1024, height: 768 },
        desktop: { width: 1440, height: 900 },
        large: { width: 1920, height: 1080 },
      };
      if (devicePreset === 'full') {
        set({ devicePreset, previewWidth: 1200, previewHeight: 800 });
      } else if (presets[devicePreset]) {
        set({
          devicePreset,
          previewWidth: presets[devicePreset].width,
          previewHeight: presets[devicePreset].height,
        });
      } else {
        set({ devicePreset });
      }
    },
    setPreviewWidth: (previewWidth) => set({ previewWidth }),
    setPreviewHeight: (previewHeight) => set({ previewHeight }),
    resetPreviewSettings: () => set({
      inspectMode: false,
      consoleView: true,
      editorTheme: 'light',
      previewTheme: 'light',
      devicePreset: 'full',
      previewWidth: 1200,
      previewHeight: 800,
    }),

    // ── Save / publish ──────────────────────────────────────────────────────
    setSaving: (isSaving) => set({ isSaving }),
    setLastSaved: (lastSaved) => set({ lastSaved }),
    setIsPublished: (isPublished, slug) =>
      set(s => withProjectSync({ isPublished, publishedSlug: slug ?? null }, s) as any),

    // ── Load / reset ────────────────────────────────────────────────────────
    loadSnippet: ({ id, title, description, category, tags, files, isPublished, slug }) => {
      const sanitizedFiles = (files || []).map(f => ({
        ...f,
        id: f.id || (f as any)._id || uuidv4(),
      }));
      const partial: Partial<EditorState> = {
        projectId: id, title, description, category, tags, files: sanitizedFiles,
        previewFiles: sanitizedFiles,
        executionOutput: null,
        isExecuting: false,
        activeFileId: sanitizedFiles[0]?.id ?? null, activeFileIndex: 0,
        isPublished, publishedSlug: slug ?? null, lastSaved: new Date(),
        originalFilesCode: JSON.stringify(sanitizedFiles),
      };
      set(s => ({ ...withProjectSync(partial, s), ...partial }) as any);
    },

    resetEditor: () => {
      const freshFiles: EditorFile[] = [
        { id: uuidv4(), fileName: 'index.html', language: 'html', code: `<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8" />\n  <title>New Snippet</title>\n</head>\n<body>\n  <h1>Hello!</h1>\n</body>\n</html>` },
      ];
      const reset: EditorState = { 
        ...initialState, 
        files: freshFiles, 
        previewFiles: freshFiles, 
        activeFileId: freshFiles[0].id, 
        currentProject: null,
        originalFilesCode: JSON.stringify(freshFiles)
      };
      set({ ...reset, currentProject: buildProject(reset) });
    },
  };
});
