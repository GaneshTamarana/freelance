"use client";

import React, { useState } from "react";
import { Plus, X, ChevronDown, Loader2 } from "lucide-react";
import { freelanceApi } from "@/lib/freelance-api";
import { toast } from "sonner";

interface Language {
  name: string;
  level: string;
}

interface LanguagesSectionProps {
  languages: Language[];
  onUpdate?: (updatedList: Language[]) => void;
  readOnly?: boolean;
}

export default function LanguagesSection({ languages, onUpdate, readOnly = false }: LanguagesSectionProps) {
  const [showLangForm, setShowLangForm] = useState(false);
  const [langName, setLangName] = useState("English");
  const [langLevel, setLangLevel] = useState("Fluent");
  const [savingLanguages, setSavingLanguages] = useState(false);
  const inputClass = "w-full h-11 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-900 placeholder:text-slate-400 outline-none transition-all focus:border-blue-500 focus:ring-4 focus:ring-blue-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:placeholder:text-zinc-500 dark:focus:ring-blue-950/40";
  const primaryButtonClass = "inline-flex h-10 items-center justify-center gap-1.5 rounded-md bg-blue-600 px-5 text-xs sm:text-sm font-bold text-white shadow-sm transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer";
  const secondaryButtonClass = "inline-flex h-10 items-center justify-center rounded-md border border-slate-200 px-4 text-xs sm:text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900 cursor-pointer";

  const handleAddLanguage = async () => {
    if (languages.some((l) => l.name.toLowerCase() === langName.toLowerCase())) {
      toast.error("Language already added");
      return;
    }
    const newEntry = { name: langName, level: langLevel };
    const updatedList = [...languages, newEntry];

    try {
      setSavingLanguages(true);
      // Map back to string array if API requires list of string descriptions or if profile accepts object list
      // Note: We replicate the parent behavior of updateMyProfile and updateUserProfile
      const payloadList = updatedList.map(l => `${l.name} (${l.level})`);
      
      await freelanceApi.updateUserProfile({ languages: payloadList });
      await freelanceApi.updateMyProfile({ languages: payloadList });
      
      onUpdate?.(updatedList);
      setShowLangForm(false);
      setLangName("English");
      setLangLevel("Fluent");
      toast.success("Language added successfully!");
    } catch {
      toast.error("Failed to add language");
    } finally {
      setSavingLanguages(false);
    }
  };

  const handleRemoveLanguage = async (name: string) => {
    const updatedList = languages.filter((l) => l.name !== name);
    try {
      setSavingLanguages(true);
      const payloadList = updatedList.map(l => `${l.name} (${l.level})`);
      
      await freelanceApi.updateUserProfile({ languages: payloadList });
      await freelanceApi.updateMyProfile({ languages: payloadList });
      
      onUpdate?.(updatedList);
      toast.success("Language removed!");
    } catch {
      toast.error("Failed to remove language");
    } finally {
      setSavingLanguages(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 font-plus-jakarta relative w-full">
      <div className="flex justify-between items-center mb-0">
        <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-zinc-100 tracking-tight">Languages</h2>
        {!readOnly && !showLangForm && (
          <button 
            type="button"
            onClick={() => setShowLangForm(true)}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-slate-200 px-3 text-xs font-bold text-slate-900 transition-colors hover:bg-slate-50 dark:border-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-900 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        )}
      </div>

      {!readOnly && showLangForm && (
        <div className="flex flex-col gap-6 rounded-md border border-dashed border-blue-200 bg-blue-50/30 p-4 sm:p-6 mb-4 w-full dark:border-blue-900/60 dark:bg-blue-950/10">
          <h3 className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">Add Language</h3>
          
          <div className="flex flex-col gap-4 w-full">
            {/* Select Language */}
            <div className="relative w-full">
              <select 
                className={`${inputClass} appearance-none cursor-pointer`}
                value={langName}
                onChange={(e) => setLangName(e.target.value)}
              >
                <option value="English">English</option>
                <option value="Telugu">Telugu</option>
                <option value="Hindi">Hindi</option>
                <option value="Spanish">Spanish</option>
                <option value="French">French</option>
                <option value="German">German</option>
                <option value="Mandarin">Mandarin</option>
                <option value="Japanese">Japanese</option>
              </select>
              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B7280] pointer-events-none" />
            </div>

            {/* Proficiency Level */}
            <div className="relative w-full">
              <select 
                className={`${inputClass} appearance-none cursor-pointer`}
                value={langLevel}
                onChange={(e) => setLangLevel(e.target.value)}
              >
                <option value="Basic">Basic</option>
                <option value="Conversational">Conversational</option>
                <option value="Fluent">Fluent</option>
                <option value="Native Speaker">Native Speaker</option>
              </select>
              <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#6B7280] pointer-events-none" />
            </div>

            {/* Action buttons */}
            <div className="flex flex-col-reverse sm:flex-row justify-end items-stretch sm:items-center gap-3 pt-2 w-full">
              <button 
                type="button"
                onClick={() => {
                  setShowLangForm(false);
                  setLangName("English");
                  setLangLevel("Fluent");
                }}
                className={secondaryButtonClass}
              >
                Cancel
              </button>
              <button 
                type="button"
                onClick={handleAddLanguage}
                disabled={savingLanguages}
                className={primaryButtonClass}
              >
                {savingLanguages && <Loader2 className="w-3.5 h-3.5 animate-spin mr-1" />}
                Add
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="flex flex-col gap-3">
        {languages.map((l: any) => (
          <div 
            key={l.name} 
            className="relative w-full min-h-[46px] bg-slate-50/70 dark:bg-zinc-900/60 border border-slate-200/80 dark:border-zinc-800 rounded-md flex items-center justify-between gap-4 px-4 py-3 group/item"
          >
            <span className="text-slate-900 dark:text-zinc-100 font-bold text-sm">
              {l.name}
            </span>
            <span className="text-slate-500 dark:text-zinc-400 font-mono tabular-nums font-bold text-xs">
              {l.level}
            </span>
            
            {!readOnly && (
              <button 
                onClick={() => handleRemoveLanguage(l.name)}
                className="absolute -top-2.5 -right-2.5 flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:text-zinc-500 dark:hover:bg-rose-950/30 dark:hover:text-rose-400"
                title={`Remove ${l.name}`}
              >
                <X className="h-3.5 w-3.5 stroke-[3]" />
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
