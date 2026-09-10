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
  verticalListSortingStrategy,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Plus, Trash2, FileCode2, GripVertical, Edit2, Check, X } from 'lucide-react';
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

interface SortableFileItemProps {
  file: EditorFile;
  isActive: boolean;
  canDelete: boolean;
  isDark: boolean;
  onSelect: () => void;
  onDelete: () => void;
  onRename: (name: string) => void;
}

function SortableFileItem({ file, isActive, canDelete, isDark, onSelect, onDelete, onRename }: SortableFileItemProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: file.id });
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState(file.fileName);

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.4 : 1,
  };

  const icon = getFileIcon(file.fileName);

  const commitRename = () => {
    if (editName.trim() && editName.trim() !== file.fileName) {
      onRename(editName.trim());
    } else {
      setEditName(file.fileName);
    }
    setIsEditing(false);
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`
        group flex items-center gap-1.5 px-2 py-1.5 rounded-md cursor-pointer
        transition-all duration-150 text-sm
        ${isActive
          ? (isDark ? 'bg-[#292e42] text-[#c0caf5]' : 'bg-blue-55 border-slate-100 text-blue-600 font-semibold bg-blue-50/70')
          : (isDark ? 'text-[#565f89] hover:bg-[#1f2335] hover:text-[#a9b1d6]' : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900')
        }
      `}
    >
      <button
        {...attributes}
        {...listeners}
        className={`${isDark ? 'text-[#3b4261] hover:text-[#565f89]' : 'text-slate-300 hover:text-slate-500'} flex-shrink-0 cursor-grab active:cursor-grabbing`}
      >
        <GripVertical size={12} />
      </button>

      <div onClick={onSelect} className="flex items-center gap-1.5 flex-1 min-w-0">
        {icon ? (
          <img src={icon} alt="" className="w-3.5 h-3.5 flex-shrink-0" />
        ) : (
          <FileCode2 size={13} className={`flex-shrink-0 ${isActive ? 'text-blue-500' : 'text-slate-400'}`} />
        )}
        {isEditing ? (
          <input
            autoFocus
            value={editName}
            onChange={e => setEditName(e.target.value)}
            onBlur={commitRename}
            onKeyDown={e => { if (e.key === 'Enter') commitRename(); if (e.key === 'Escape') { setEditName(file.fileName); setIsEditing(false); } }}
            className={`text-xs px-1.5 py-0.5 rounded border outline-none w-full ${isDark ? 'bg-[#1a1b26] text-[#c0caf5] border-[#7c3aed]' : 'bg-white text-slate-800 border-blue-500'}`}
            onClick={e => e.stopPropagation()}
          />
        ) : (
          <span className="truncate text-xs font-medium">{file.fileName}</span>
        )}
      </div>

      <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
        {isEditing ? (
          <>
            <button onClick={(e) => { e.stopPropagation(); commitRename(); }} className={`p-0.5 rounded text-green-500 ${isDark ? 'hover:bg-[#3b4261]' : 'hover:bg-slate-100'}`}>
              <Check size={10} />
            </button>
            <button onClick={(e) => { e.stopPropagation(); setEditName(file.fileName); setIsEditing(false); }} className={`p-0.5 rounded text-red-500 ${isDark ? 'hover:bg-[#3b4261]' : 'hover:bg-slate-100'}`}>
              <X size={10} />
            </button>
          </>
        ) : (
          <>
            <button
              onClick={(e) => { e.stopPropagation(); setEditName(file.fileName); setIsEditing(true); }}
              className={`p-0.5 rounded ${isDark ? 'hover:bg-[#3b4261] text-[#565f89] hover:text-[#a9b1d6]' : 'hover:bg-slate-100 text-slate-400 hover:text-slate-700'}`}
            >
              <Edit2 size={10} />
            </button>
            {canDelete && (
              <button
                onClick={(e) => { e.stopPropagation(); onDelete(); }}
                className={`p-0.5 rounded hover:text-red-500 ${isDark ? 'hover:bg-[#3b4261] text-[#565f89]' : 'hover:bg-slate-100 text-slate-400'}`}
              >
                <Trash2 size={10} />
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export default function EditorSidebar({ theme = 'light', isMobile = false }: { theme?: 'light' | 'dark'; isMobile?: boolean }) {
  const files = useEditorStore(s => s.files);
  const activeFileId = useEditorStore(s => s.activeFileId);
  const setActiveFile = useEditorStore(s => s.setActiveFile);
  const removeFile = useEditorStore(s => s.removeFile);
  const addFile = useEditorStore(s => s.addFile);
  const updateFileName = useEditorStore(s => s.updateFileName);
  const reorderFiles = useEditorStore(s => s.reorderFiles);

  const [isAddingFile, setIsAddingFile] = useState(false);
  const [newFileName, setNewFileName] = useState('');

  const isDark = theme === 'dark';

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const from = files.findIndex(f => f.id === active.id);
    const to = files.findIndex(f => f.id === over.id);
    if (from !== -1 && to !== -1) reorderFiles(from, to);
  };

  const handleAddFile = () => {
    if (newFileName.trim()) {
      addFile(newFileName.trim());
      setNewFileName('');
    }
    setIsAddingFile(false);
  };

  return (
    <div className={`flex flex-col h-full flex-shrink-0 border-r transition-colors duration-300 ${isMobile ? 'w-full border-r-0' : 'w-48'
      } ${isDark ? 'bg-[#13141f] border-[#2a2b3d]' : 'bg-white border-slate-200'}`}>
      <div className={`flex items-center justify-between px-3 py-2.5 border-b ${isDark ? 'border-[#2a2b3d]' : 'border-slate-100'}`}>
        <span className={`text-[10px] font-semibold uppercase tracking-widest ${isDark ? 'text-[#3b4261]' : 'text-slate-450'}`}>Files</span>
        <button
          onClick={() => setIsAddingFile(true)}
          className={`w-5 h-5 flex items-center justify-center rounded transition-colors ${isDark ? 'text-[#565f89] hover:text-[#c0caf5] hover:bg-[#292e42]' : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'}`}
          title="New file"
        >
          <Plus size={12} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-1.5 space-y-0.5">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={files.map(f => f.id)} strategy={verticalListSortingStrategy}>
            {files.map(file => (
              <SortableFileItem
                key={file.id}
                file={file}
                isActive={file.id === activeFileId}
                isDark={isDark}
                canDelete={files.length > 1}
                onSelect={() => setActiveFile(file.id)}
                onDelete={() => removeFile(file.id)}
                onRename={(name) => updateFileName(file.id, name)}
              />
            ))}
          </SortableContext>
        </DndContext>

        {isAddingFile && (
          <div className="flex items-center gap-1 px-2 py-1">
            <input
              autoFocus
              value={newFileName}
              onChange={e => setNewFileName(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter') handleAddFile(); if (e.key === 'Escape') { setIsAddingFile(false); setNewFileName(''); } }}
              onBlur={handleAddFile}
              placeholder="filename.js"
              className={`text-xs px-2 py-1 rounded border outline-none w-full ${isDark ? 'bg-[#1a1b26] text-[#c0caf5] border-[#7c3aed]' : 'bg-white text-slate-800 border-blue-500'}`}
            />
          </div>
        )}
      </div>
    </div>
  );
}
