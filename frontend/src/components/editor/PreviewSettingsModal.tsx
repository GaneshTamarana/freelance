'use client';

import React from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  RotateCcw,
  Maximize2,
  Smartphone,
  Tablet,
  Laptop,
  Monitor,
  Tv,
  Columns2,
  Rows2
} from 'lucide-react';
import { useEditorStore } from '@/stores/editor-store';

interface PresetOption {
  value: string;
  label: string;
  icon: React.ReactNode;
}

const PRESET_OPTIONS: PresetOption[] = [
  { value: 'full', label: 'Full View', icon: <Maximize2 size={15} /> },
  { value: 'mobile', label: 'Mobile', icon: <Smartphone size={15} /> },
  { value: 'small', label: 'Small', icon: <Smartphone size={11} /> },
  { value: 'tablet', label: 'Tablet', icon: <Tablet size={15} /> },
  { value: 'laptop', label: 'Laptop', icon: <Laptop size={15} /> },
  { value: 'desktop', label: 'Desktop', icon: <Monitor size={15} /> },
  { value: 'large', label: 'Large Screen', icon: <Tv size={15} /> },
];

interface ToggleSwitchProps {
  active: boolean;
  onChange: (v: boolean) => void;
  label: string;
  isDark: boolean;
}

const ToggleSwitch = ({ active, onChange, label, isDark }: ToggleSwitchProps) => (
  <div className={`flex items-center justify-between p-3 rounded-xl border transition-all ${isDark ? 'bg-slate-900/40 border-[#2a2b3d]' : 'bg-slate-50 border-slate-200'
    }`}>
    <span className={`text-[11px] font-semibold ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>{label}</span>
    <button
      type="button"
      onClick={() => onChange(!active)}
      className={`relative inline-flex h-5 w-9 flex-shrink-0 cursor-pointer rounded-full border border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${active ? 'bg-blue-600' : (isDark ? 'bg-slate-700' : 'bg-slate-300')
        }`}
    >
      <span
        className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow-md transition duration-200 ease-in-out ${active ? 'translate-x-4' : 'translate-x-0'
          }`}
      />
    </button>
  </div>
);

interface PreviewSettingsModalProps {
  theme?: 'light' | 'dark';
}

export function PreviewSettingsModal({ theme = 'light' }: PreviewSettingsModalProps) {
  const isDark = theme === 'dark';
  const isOpen = useEditorStore(s => s.isPreviewSettingsOpen);
  const closePreviewSettings = useEditorStore(s => s.closePreviewSettings);

  // States from store
  const inspectMode = useEditorStore(s => s.inspectMode);
  const consoleView = useEditorStore(s => s.consoleView);
  const editorTheme = useEditorStore(s => s.editorTheme);
  const previewTheme = useEditorStore(s => s.previewTheme);
  const devicePreset = useEditorStore(s => s.devicePreset);
  const previewWidth = useEditorStore(s => s.previewWidth);
  const previewHeight = useEditorStore(s => s.previewHeight);
  const splitDirection = useEditorStore(s => s.splitDirection);

  // Actions from store
  const setInspectMode = useEditorStore(s => s.setInspectMode);
  const setConsoleView = useEditorStore(s => s.setConsoleView);
  const setEditorTheme = useEditorStore(s => s.setEditorTheme);
  const setPreviewTheme = useEditorStore(s => s.setPreviewTheme);
  const setDevicePreset = useEditorStore(s => s.setDevicePreset);
  const setPreviewWidth = useEditorStore(s => s.setPreviewWidth);
  const setPreviewHeight = useEditorStore(s => s.setPreviewHeight);
  const setSplitDirection = useEditorStore(s => s.setSplitDirection);
  const resetPreviewSettings = useEditorStore(s => s.resetPreviewSettings);

  if (!isOpen) return null;

  const handleWidthChange = (val: number) => {
    setPreviewWidth(val);
    if (devicePreset !== 'custom') {
      setDevicePreset('custom');
    }
  };

  const handleHeightChange = (val: number) => {
    setPreviewHeight(val);
    if (devicePreset !== 'custom') {
      setDevicePreset('custom');
    }
  };

  const modalContent = (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center">
      {/* Backdrop */}
      <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm" onClick={closePreviewSettings} />

      {/* Modal Card */}
      <div className={`relative border rounded-2xl shadow-2xl w-full max-w-[440px] mx-4 p-6 z-10 transition-all ${isDark ? 'bg-[#18181c] border-slate-800' : 'bg-white border-slate-200'
        }`}>
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className={`text-base font-bold ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>Preview Settings</h2>
          <button onClick={closePreviewSettings} className={`p-1 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors ${isDark ? 'text-slate-400 hover:text-slate-200' : 'text-slate-400 hover:text-slate-700'
            }`}>
            <X size={16} />
          </button>
        </div>

        {/* Interface Settings */}
        <div className="mb-5">
          <label className={`text-[10px] font-bold tracking-wider uppercase mb-2.5 block ${isDark ? 'text-slate-500' : 'text-slate-450'}`}>
            Interface Settings
          </label>
          <div className="grid grid-cols-2 gap-3">
            <ToggleSwitch
              label="Inspect Mode"
              active={inspectMode}
              onChange={setInspectMode}
              isDark={isDark}
            />
            <ToggleSwitch
              label="Console View"
              active={consoleView}
              onChange={setConsoleView}
              isDark={isDark}
            />
          </div>
        </div>

        {/* Theme Settings */}
        <div className="mb-5">
          <label className={`text-[10px] font-bold tracking-wider uppercase mb-2.5 block ${isDark ? 'text-slate-500' : 'text-slate-450'}`}>
            Theme Settings
          </label>
          <div className="grid grid-cols-2 gap-3">
            <ToggleSwitch
              label="Editor Theme"
              active={editorTheme === 'dark'}
              onChange={(v) => setEditorTheme(v ? 'dark' : 'light')}
              isDark={isDark}
            />
            <ToggleSwitch
              label="Preview Theme"
              active={previewTheme === 'dark'}
              onChange={(v) => setPreviewTheme(v ? 'dark' : 'light')}
              isDark={isDark}
            />
          </div>
        </div>

        {/* Layout Arrangement */}
        <div className="mb-5">
          <label className={`text-[10px] font-bold tracking-wider uppercase mb-2.5 block ${isDark ? 'text-slate-500' : 'text-slate-450'}`}>
            Layout Arrangement
          </label>
          <div className="grid grid-cols-2 gap-3">
            {([
              { value: 'horizontal', label: 'Side by Side', icon: <Columns2 size={16} /> },
              { value: 'vertical', label: 'Top & Bottom', icon: <Rows2 size={16} /> },
            ] as const).map(opt => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setSplitDirection(opt.value)}
                className={`
                  flex items-center gap-2.5 p-3 rounded-xl border transition-all text-sm font-medium
                  ${splitDirection === opt.value
                    ? isDark
                      ? 'bg-[#7c3aed]/15 border-[#7c3aed]/50 text-[#c4b5fd]'
                      : 'bg-blue-50 border-blue-400 text-blue-700'
                    : isDark
                      ? 'bg-slate-900/40 border-[#2a2b3d] text-slate-400 hover:border-slate-600'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:border-slate-350'
                  }
                `}
              >
                {opt.icon}
                <span className="text-[11px] font-semibold">{opt.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Device Presets */}
        <div className="mb-5">
          <label className={`text-[10px] font-bold tracking-wider uppercase mb-2.5 block ${isDark ? 'text-slate-500' : 'text-slate-450'}`}>
            Device Presets
          </label>
          <div className="grid grid-cols-4 gap-2">
            {PRESET_OPTIONS.map((preset) => {
              const active = devicePreset === preset.value;
              return (
                <button
                  key={preset.value}
                  type="button"
                  onClick={() => setDevicePreset(preset.value)}
                  className={`
                    flex flex-col items-center justify-center p-2.5 rounded-xl border transition-all h-[60px] cursor-pointer
                    ${active
                      ? 'border-blue-600 bg-blue-600/10 text-blue-600 dark:text-blue-400'
                      : isDark
                        ? 'border-slate-800 bg-slate-900/20 text-slate-400 hover:border-slate-700 hover:text-slate-300'
                        : 'border-slate-200 bg-slate-50 text-slate-500 hover:border-slate-350 hover:bg-slate-100'
                    }
                  `}
                >
                  {preset.icon}
                  <span className="text-[9px] font-semibold mt-1 tracking-tight whitespace-nowrap">{preset.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Width Slider */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-1.5">
            <span className={`text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-500' : 'text-slate-450'}`}>Width</span>
            <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400">{previewWidth}px</span>
          </div>
          <input
            type="range"
            min="320"
            max="1920"
            value={previewWidth}
            onChange={(e) => handleWidthChange(Number(e.target.value))}
            className="w-full h-1 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-600"
          />
        </div>

        {/* Height Slider */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-1.5">
            <span className={`text-[10px] font-bold uppercase tracking-wider ${isDark ? 'text-slate-500' : 'text-slate-450'}`}>Height</span>
            <span className="text-[10px] font-bold text-blue-600 dark:text-blue-400">{previewHeight}px</span>
          </div>
          <input
            type="range"
            min="200"
            max="1080"
            value={previewHeight}
            onChange={(e) => handleHeightChange(Number(e.target.value))}
            className="w-full h-1 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-blue-600"
          />
        </div>

        {/* Footer Actions */}
        <div className="flex items-center gap-3 pt-2">
          <button
            type="button"
            onClick={resetPreviewSettings}
            className={`flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer transition-colors shadow-sm ${isDark
              ? 'border-slate-800 bg-[#18181c] text-slate-300 hover:bg-slate-800 hover:text-white'
              : 'border-slate-200 bg-white text-slate-650 hover:bg-slate-50 hover:text-slate-800'
              }`}
          >
            <RotateCcw size={13} />
            <span>Reset</span>
          </button>
          <button
            type="button"
            onClick={closePreviewSettings}
            className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-all text-center shadow-md shadow-blue-500/10 cursor-pointer"
          >
            Apply & Close
          </button>
        </div>
      </div>
    </div>
  );

  return typeof document !== 'undefined' ? createPortal(modalContent, document.body) : null;
}

export default PreviewSettingsModal;
