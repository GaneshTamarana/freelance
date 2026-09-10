'use client';

import React, { useState } from 'react';
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  horizontalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { X, Plus, Folder } from 'lucide-react';
import { useEditorStore, EditorFile } from '@/stores/editor-store';

const FILE_ICONS: Record<string, string> = {
  html: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/html5/html5-original.svg',
  css: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/css3/css3-original.svg',
  js: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/javascript/javascript-original.svg',
  jsx: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/react/react-original.svg',
  ts: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/typescript/typescript-original.svg',
  tsx: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/react/react-original.svg',
  py: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/python/python-original.svg',
  java: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/java/java-original.svg',
  php: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/php/php-original.svg',
  sql: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/mysql/mysql-original.svg',
};

function getFileIcon(fileName: string) {
  const ext = fileName.split('.').pop()?.toLowerCase() || '';
  return FILE_ICONS[ext] || null;
}

interface SortableTabProps {
  file: EditorFile;
  isActive: boolean;
  theme?: 'light' | 'dark';
  onSelect: () => void;
  onClose: () => void;
}

function SortableTab({ file, isActive, theme = 'light', onSelect, onClose }: SortableTabProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: file.id,
  });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 50 : 'auto',
  };

  const icon = getFileIcon(file.fileName);
  const isDark = theme === 'dark';

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      className={`
        group relative flex items-center gap-1.5 px-3 py-2 text-sm font-medium
        border-r whitespace-nowrap cursor-pointer select-none
        transition-colors duration-150
        ${isDark ? 'border-[#2a2b3d]' : 'border-slate-200'}
        ${isActive
          ? isDark
            ? 'bg-[#1a1b26] text-[#c0caf5] border-t-2 border-t-[#7c3aed]'
            : 'bg-white text-blue-600 border-t-2 border-t-blue-500'
          : isDark
            ? 'bg-[#13141f] text-[#565f89] hover:bg-[#1a1b26] hover:text-[#a9b1d6] border-t-2 border-t-transparent'
            : 'bg-slate-50/50 text-slate-500 hover:bg-slate-100 hover:text-slate-750 border-t-2 border-t-transparent'
        }
      `}
    >
      <div {...listeners} className="flex items-center gap-1.5 flex-1" onClick={onSelect}>
        {icon ? (
          <img src={icon} alt="" className="w-3.5 h-3.5 flex-shrink-0" />
        ) : (
          <span className="w-3.5 h-3.5 flex-shrink-0 text-[10px] text-[#565f89]">📄</span>
        )}
        <span className="max-w-[100px] truncate">{file.fileName}</span>
      </div>
      <button
        onClick={(e) => { e.stopPropagation(); onClose(); }}
        className={`
          flex-shrink-0 w-4 h-4 rounded flex items-center justify-center
          transition-opacity duration-100
          ${isActive ? 'opacity-60 hover:opacity-100' : 'opacity-0 group-hover:opacity-60 hover:opacity-100'}
          ${isDark ? 'hover:bg-[#292e42]' : 'hover:bg-slate-200'}
        `}
      >
        <X size={10} />
      </button>
      {isActive && (
        <span className={`absolute bottom-0 left-0 right-0 h-[2px] rounded-t-sm ${isDark ? 'bg-[#7c3aed]' : 'bg-blue-500'}`} />
      )}
    </div>
  );
}

interface NewFileInputProps {
  theme?: 'light' | 'dark';
  onConfirm: (name: string) => void;
  onCancel: () => void;
}

function NewFileInput({ theme = 'light', onConfirm, onCancel }: NewFileInputProps) {
  const [name, setName] = useState('');
  const isDark = theme === 'dark';

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && name.trim()) {
      onConfirm(name.trim());
    } else if (e.key === 'Escape') {
      onCancel();
    }
  };

  return (
    <div className={`flex items-center px-2 border-r ${isDark ? 'border-[#2a2b3d] bg-[#1a1b26]' : 'border-slate-200 bg-white'}`}>
      <input
        autoFocus
        value={name}
        onChange={e => setName(e.target.value)}
        onKeyDown={handleKeyDown}
        onBlur={() => { if (name.trim()) onConfirm(name.trim()); else onCancel(); }}
        placeholder="filename.js"
        className={`text-sm px-2 py-1 rounded border outline-none w-32 ${isDark
            ? 'bg-[#292e42] text-[#c0caf5] border-[#7c3aed] focus:border-[#7c3aed]'
            : 'bg-slate-50 text-slate-800 border-slate-200 focus:border-blue-500'
          }`}
      />
    </div>
  );
}

interface EditorTabsProps {
  theme?: 'light' | 'dark';
}

export function EditorTabs({ theme = 'light' }: EditorTabsProps) {
  const files = useEditorStore(s => s.files);
  const activeFileId = useEditorStore(s => s.activeFileId);
  const setActiveFile = useEditorStore(s => s.setActiveFile);
  const removeFile = useEditorStore(s => s.removeFile);
  const addFile = useEditorStore(s => s.addFile);
  const reorderFiles = useEditorStore(s => s.reorderFiles);
  const toggleSidebar = useEditorStore(s => s.toggleSidebar);
  const isSidebarOpen = useEditorStore(s => s.isSidebarOpen);

  const [isAddingFile, setIsAddingFile] = useState(false);
  const isDark = theme === 'dark';

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const fromIndex = files.findIndex(f => f.id === active.id);
    const toIndex = files.findIndex(f => f.id === over.id);
    if (fromIndex !== -1 && toIndex !== -1) reorderFiles(fromIndex, toIndex);
  };

  return (
    <div className={`flex items-stretch h-10 border-b overflow-x-auto no-scrollbar flex-shrink-0 ${isDark ? 'bg-[#13141f] border-[#2a2b3d]' : 'bg-slate-50 border-slate-200'
      }`}>
      {/* Mobile Sidebar Toggle beside files */}
      <button
        onClick={toggleSidebar}
        className={`md:hidden flex items-center justify-center px-3 border-r transition-colors flex-shrink-0 ${isDark
            ? 'text-[#565f89] hover:text-[#c0caf5] border-[#2a2b3d] hover:bg-[#1a1b26]'
            : 'text-slate-500 hover:text-slate-800 border-slate-200 hover:bg-slate-200/50'
          }`}
        title="Toggle Files"
      >
        <Folder size={14} className={isSidebarOpen ? (isDark ? 'text-[#7c3aed]' : 'text-blue-500') : ''} />
      </button>
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
        <SortableContext items={files.map(f => f.id)} strategy={horizontalListSortingStrategy}>
          {files.map(file => (
            <SortableTab
              key={file.id}
              file={file}
              isActive={file.id === activeFileId}
              theme={theme}
              onSelect={() => setActiveFile(file.id)}
              onClose={() => removeFile(file.id)}
            />
          ))}
        </SortableContext>
      </DndContext>

      {isAddingFile ? (
        <NewFileInput
          theme={theme}
          onConfirm={(name) => { addFile(name); setIsAddingFile(false); }}
          onCancel={() => setIsAddingFile(false)}
        />
      ) : (
        <button
          onClick={() => setIsAddingFile(true)}
          className={`flex items-center justify-center w-9 transition-colors flex-shrink-0 ${isDark
              ? 'text-[#565f89] hover:text-[#c0caf5] hover:bg-[#1a1b26]'
              : 'text-slate-400 hover:text-slate-700 hover:bg-slate-200/50'
            }`}
          title="New file"
        >
          <Plus size={14} />
        </button>
      )}
    </div>
  );
}

export default EditorTabs;
