'use client';

import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useEditorStore } from '@/stores/editor-store';
import apiClient from '@/lib/api-client';
import { toast } from 'sonner';

const CATEGORIES = ['web', 'javascript', 'typescript', 'python', 'css', 'react', 'node', 'sql', 'other'];

interface SaveProjectModalProps {
  userId: string;
  theme?: 'light' | 'dark';
}

export function SaveProjectModal({ userId, theme = 'light' }: SaveProjectModalProps) {
  const isDark = theme === 'dark';
  const isSaveModalOpen = useEditorStore(s => s.isSaveModalOpen);
  const closeSaveModal = useEditorStore(s => s.closeSaveModal);
  const title = useEditorStore(s => s.title);
  const description = useEditorStore(s => s.description);
  const category = useEditorStore(s => s.category);
  const tags = useEditorStore(s => s.tags);
  const files = useEditorStore(s => s.files);
  const projectId = useEditorStore(s => s.projectId);
  const setTitle = useEditorStore(s => s.setTitle);
  const setDescription = useEditorStore(s => s.setDescription);
  const setCategory = useEditorStore(s => s.setCategory);
  const setTags = useEditorStore(s => s.setTags);
  const setSaving = useEditorStore(s => s.setSaving);
  const setLastSaved = useEditorStore(s => s.setLastSaved);
  const loadSnippet = useEditorStore(s => s.loadSnippet);

  const [isSaving, setIsSavingLocal] = useState(false);
  const [tagInput, setTagInput] = useState('');
  const [isCategoryOpen, setIsCategoryOpen] = useState(false);
  const addTag = () => {
    const t = tagInput.trim().toLowerCase();
    if (t && !tags.includes(t) && tags.length < 8) {
      setTags([...tags, t]);
    }
    setTagInput('');
  };


  const removeTag = (tag: string) => setTags(tags.filter(t => t !== tag));

  const handleSave = async () => {
    if (!title.trim()) { toast.error('Please enter a title'); return; }
    setIsSavingLocal(true);
    setSaving(true);
    try {
      const cleanedFiles = files.map((f: any) => ({
        id: f.id || f._id,
        fileName: f.fileName,
        code: f.code || '',
        language: f.language || 'plaintext'
      }));
      let res;
      if (projectId) {
        const payload = { title, description, category, tags, files: cleanedFiles };
        res = await apiClient.put(`/snippets/${projectId}`, payload, { headers: { 'ngrok-skip-browser-warning': 'true' } });
      } else {
        const payload = { title, description, category, tags, files: cleanedFiles, createdBy: userId };
        res = await apiClient.post('/snippets', payload, { headers: { 'ngrok-skip-browser-warning': 'true' } });
      }
      const saved = res.data;
      loadSnippet({
        id: saved._id,
        title: saved.title,
        description: saved.description || '',
        category: saved.category || 'web',
        tags: saved.tags || [],
        files: saved.files || files,
        isPublished: saved.isPublished || false,
        slug: saved.slug,
      });
      setLastSaved(new Date());
      localStorage.removeItem('eduprova:editor:draft');
      toast.success('Snippet saved!');
      closeSaveModal();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to save');
    } finally {
      setIsSavingLocal(false);
      setSaving(false);
    }
  };

  if (!isSaveModalOpen) return null;

  const modalContent = (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center">
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={closeSaveModal} />
      <div className={`relative border rounded-2xl shadow-2xl w-full max-w-md mx-4 p-6 z-10 transition-all ${isDark ? 'bg-[#1a1b26] border-[#2a2b3d]' : 'bg-white border-slate-200'
        }`}>
        <div className="flex items-center justify-between mb-6">
          <h2 className={`text-lg font-bold ${isDark ? 'text-[#c0caf5]' : 'text-slate-800'}`}>Save Snippet</h2>
          <button onClick={closeSaveModal} className={`transition-colors ${isDark ? 'text-[#565f89] hover:text-[#c0caf5]' : 'text-slate-400 hover:text-slate-700'
            }`}>
            <X size={18} />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className={`text-xs font-semibold uppercase tracking-wider mb-1.5 block ${isDark ? 'text-[#565f89]' : 'text-slate-500'}`}>Title *</label>
            <input
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="My awesome snippet"
              className={`w-full border rounded-lg px-3 py-2 text-sm outline-none transition-colors ${isDark
                  ? 'bg-[#13141f] border-[#2a2b3d] text-[#c0caf5] placeholder-[#3b4261] focus:border-[#7c3aed]'
                  : 'bg-slate-50 border-slate-200 text-slate-800 placeholder-slate-400 focus:border-blue-500'
                }`}
            />
          </div>

          <div>
            <label className={`text-xs font-semibold uppercase tracking-wider mb-1.5 block ${isDark ? 'text-[#565f89]' : 'text-slate-500'}`}>Description</label>
            <textarea
              value={description}
              onChange={e => setDescription(e.target.value)}
              placeholder="What does this snippet do?"
              rows={3}
              className={`w-full border rounded-lg px-3 py-2 text-sm outline-none transition-colors resize-none ${isDark
                  ? 'bg-[#13141f] border-[#2a2b3d] text-[#c0caf5] placeholder-[#3b4261] focus:border-[#7c3aed]'
                  : 'bg-slate-50 border-slate-200 text-slate-800 placeholder-slate-400 focus:border-blue-500'
                }`}
            />
          </div>

          <div>
            <label className={`text-xs font-semibold uppercase tracking-wider mb-1.5 block ${isDark ? 'text-[#565f89]' : 'text-slate-500'}`}>Category</label>
            <div className="relative" data-lenis-prevent>
              {/* Category custom dropdown */}
              <button
                onClick={() => setIsCategoryOpen(!isCategoryOpen)}
                className={`flex items-center justify-between w-full px-3 py-2 text-sm rounded-lg transition-colors ${isDark
                    ? 'bg-[#13141f] border-[#2a2b3d] text-[#c0caf5] hover:bg-[#292e42]'
                    : 'bg-slate-50 border-slate-200 text-slate-800 hover:bg-slate-100'
                  }`}
              >
                <span>{category.charAt(0).toUpperCase() + category.slice(1)}</span>
                <svg className={`ml-2 h-4 w-4 transition-transform ${isCategoryOpen ? 'rotate-180' : ''}`} viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M5.23 7.21a.75.75 0 011.06.02L10 11.293l3.71-4.06a.75.75 0 111.08 1.04l-4.25 4.657a.75.75 0 01-1.08 0L5.21 8.27a.75.75 0 01.02-1.06z" clipRule="evenodd" />
                </svg>
              </button>
              {isCategoryOpen && (
                <div className={`absolute mt-1 w-full rounded-lg shadow-lg z-10 ${isDark ? 'bg-[#13141f] border-[#2a2b3d]' : 'bg-white border-gray-200'}`}
                >
                  {CATEGORIES.map(c => (
                    <button
                      key={c}
                      onClick={() => { setCategory(c); setIsCategoryOpen(false); }}
                      className={`w-full text-left px-3 py-2 text-sm ${isDark ? 'text-[#c0caf5] hover:bg-[#292e42]' : 'text-slate-800 hover:bg-slate-100'}`}
                    >
                      {c.charAt(0).toUpperCase() + c.slice(1)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div>
            <label className={`text-xs font-semibold uppercase tracking-wider mb-1.5 block ${isDark ? 'text-[#565f89]' : 'text-slate-500'}`}>Tags</label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {tags.map(tag => (
                <span key={tag} className={`flex items-center gap-1 text-xs px-2 py-0.5 rounded-full ${isDark ? 'bg-[#292e42] text-[#7aa2f7]' : 'bg-blue-100 text-blue-700'
                  }`}>
                  {tag}
                  <button onClick={() => removeTag(tag)} className={`hover:text-red-400 ${isDark ? '' : 'text-blue-400 hover:text-red-500'}`}>
                    <X size={10} />
                  </button>
                </span>
              ))}
            </div>
            <div className="flex gap-2">
              <input
                value={tagInput}
                onChange={e => setTagInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addTag(); } }}
                placeholder="Add tag, press Enter"
                className={`flex-1 border rounded-lg px-3 py-2 text-sm outline-none transition-colors ${isDark
                    ? 'bg-[#13141f] border-[#2a2b3d] text-[#c0caf5] placeholder-[#3b4261] focus:border-[#7c3aed]'
                    : 'bg-slate-50 border-slate-200 text-slate-800 placeholder-slate-400 focus:border-blue-500'
                  }`}
              />
              <button onClick={addTag} className={`px-3 py-2 text-sm rounded-lg transition-colors ${isDark
                  ? 'bg-[#292e42] text-[#a9b1d6] hover:bg-[#3b4261]'
                  : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                }`}>Add</button>
            </div>
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <button onClick={closeSaveModal} className={`flex-1 py-2.5 rounded-xl border text-sm font-medium transition-colors ${isDark
              ? 'border-[#2a2b3d] text-[#565f89] hover:border-[#3b4261] hover:text-[#a9b1d6]'
              : 'border-slate-200 text-slate-600 hover:border-slate-300 hover:bg-slate-50'
            }`}>
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={isSaving}
            className={`flex-1 py-2.5 rounded-xl text-white text-sm font-semibold disabled:opacity-50 disabled:cursor-not-allowed transition-all ${isDark
                ? 'bg-gradient-to-r from-[#7c3aed] to-[#6d28d9] hover:from-[#6d28d9] hover:to-[#5b21b6]'
                : 'bg-blue-600 hover:bg-blue-700 shadow-md shadow-blue-500/20'
              }`}
          >
            {isSaving ? 'Saving...' : projectId ? 'Update' : 'Save Snippet'}
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : null;
}

export default SaveProjectModal;
