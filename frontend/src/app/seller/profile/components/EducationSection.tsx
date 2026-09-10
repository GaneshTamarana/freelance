"use client";

import React, { useState } from "react";
import { Plus, GraduationCap, Pencil, Trash2, Loader2, Save, Building2 } from "lucide-react";
import { ModernDatePicker } from "@/components/ui/ModernDatePicker";
import { freelanceApi } from "@/lib/freelance-api";
import { toast } from "sonner";
import ConfirmationModal from "@/components/ui/ConfirmationModal";

interface EducationEntry {
  degree: string;
  school: string;
  year?: string;
  startYear?: string;
  endYear?: string;
}

interface EducationSectionProps {
  education: EducationEntry[];
  onUpdate?: (updatedList: EducationEntry[]) => void;
  readOnly?: boolean;
}

export default function EducationSection({ education, onUpdate, readOnly = false }: EducationSectionProps) {
  const [showEduForm, setShowEduForm] = useState(false);
  const [editingEduIdx, setEditingEduIdx] = useState<number | null>(null);
  const [itemToDelete, setItemToDelete] = useState<number | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  const [eduDegree, setEduDegree] = useState("");
  const [eduSchool, setEduSchool] = useState("");
  const [eduStartYear, setEduStartYear] = useState("");
  const [eduEndYear, setEduEndYear] = useState("");
  const [savingEducation, setSavingEducation] = useState(false);

  const sectionTitleClass = "text-lg sm:text-xl font-bold text-slate-900 dark:text-zinc-100 tracking-tight";
  const labelClass = "text-xs font-bold text-slate-600 dark:text-zinc-400 uppercase tracking-wider";
  const inputClass = "w-full h-11 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-900 placeholder:text-slate-400 outline-none transition-all focus:border-blue-500 focus:ring-4 focus:ring-blue-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:placeholder:text-zinc-500 dark:focus:ring-blue-950/40";
  const actionButtonClass = "inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-slate-200 px-3 text-xs font-bold text-slate-900 transition-colors hover:bg-slate-50 dark:border-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-900 cursor-pointer";
  const primaryButtonClass = "inline-flex h-10 items-center justify-center gap-1.5 rounded-md bg-blue-600 px-5 text-xs sm:text-sm font-bold text-white shadow-sm transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer";
  const secondaryButtonClass = "inline-flex h-10 items-center justify-center rounded-md border border-slate-200 px-4 text-xs sm:text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900 cursor-pointer";

  const clearEduForm = () => {
    setEduDegree("");
    setEduSchool("");
    setEduStartYear("");
    setEduEndYear("");
  };

  const handleStartEditEdu = (edu: any, idx: number) => {
    setEditingEduIdx(idx);
    setEduDegree(edu.degree || "");
    setEduSchool(edu.school || "");
    if (edu.year) {
      const parts = edu.year.split(" - ");
      setEduStartYear(parts[0] || "");
      setEduEndYear(parts[1] || "");
    } else {
      setEduStartYear(edu.startYear || "");
      setEduEndYear(edu.endYear || "");
    }
    setShowEduForm(true);
  };

  const handleSaveEducation = async () => {
    if (!eduDegree.trim() || !eduSchool.trim()) {
      toast.error("Degree and School are required");
      return;
    }

    try {
      setSavingEducation(true);
      const newEntry = {
        degree: eduDegree,
        school: eduSchool,
        startYear: eduStartYear,
        endYear: eduEndYear,
        year: eduStartYear && eduEndYear ? `${eduStartYear} - ${eduEndYear}` : eduStartYear || eduEndYear || "",
      };

      const updatedList = [...education];
      if (editingEduIdx !== null) {
        updatedList[editingEduIdx] = newEntry;
      } else {
        updatedList.push(newEntry);
      }

      await freelanceApi.updateMyProfile({ education: updatedList });
      onUpdate?.(updatedList);
      toast.success(editingEduIdx !== null ? "Education updated!" : "Education added!");
      setShowEduForm(false);
      setEditingEduIdx(null);
      clearEduForm();
    } catch {
      toast.error("Failed to save education entry");
    } finally {
      setSavingEducation(false);
    }
  };

  const executeDeleteEducation = async () => {
    if (itemToDelete === null) return;
    try {
      setSavingEducation(true);
      const updatedList = education.filter((_, idx) => idx !== itemToDelete);
      await freelanceApi.updateMyProfile({ education: updatedList });
      onUpdate?.(updatedList);
      toast.success("Education entry removed!");
    } catch {
      toast.error("Failed to remove education entry");
    } finally {
      setSavingEducation(false);
      setIsDeleteModalOpen(false);
      setItemToDelete(null);
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full">
      <div className="flex justify-between items-center gap-4 mb-0">
        <h2 className={sectionTitleClass}>Education</h2>
        {!readOnly && !showEduForm && (
          <button
            onClick={() => {
              clearEduForm();
              setEditingEduIdx(null);
              setShowEduForm(true);
            }}
            className={actionButtonClass}
          >
            <Plus className="w-3.5 h-3.5" /> Add New
          </button>
        )}
      </div>


      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full my-2">
        {(education || []).filter(Boolean).length > 0 ? (
          education.map((edu: any, i: number) => {
            if (!edu) return null;
            return (
            <div 
              key={i} 
              className="group/item relative flex items-center justify-between gap-4 py-3 px-4 rounded-md bg-white dark:bg-zinc-950 border border-slate-200/80 dark:border-zinc-800 hover:border-slate-300 dark:hover:border-zinc-700 hover:shadow-2xs transition-all"
            >
              <div className="flex items-center gap-3 min-w-0 flex-1">
                <div className="w-10 h-10 rounded-full bg-slate-50 dark:bg-zinc-900 flex items-center justify-center shrink-0 border border-slate-100 dark:border-zinc-800">
                  <GraduationCap className="w-4 h-4 text-slate-400 dark:text-zinc-500" />
                </div>
                <div className="flex flex-col min-w-0 pr-6">
                  <h4 className="text-sm font-bold text-slate-900 dark:text-zinc-100 truncate">{edu.school}</h4>
                  <span className="text-[11px] font-semibold text-slate-500 dark:text-zinc-400 truncate">
                    {edu.degree} • {edu.startYear && edu.endYear ? `${edu.startYear}-${edu.endYear}` : edu.year || ""}
                  </span>
                </div>
              </div>

              {!readOnly && (
                <div className="absolute right-2 opacity-0 group-hover/item:opacity-100 transition-opacity flex items-center gap-0.5 bg-white/90 dark:bg-zinc-950/90 backdrop-blur-sm p-1 rounded-full shadow-2xs border border-slate-100 dark:border-zinc-800">
                  <button 
                    onClick={() => handleStartEditEdu(edu, i)}
                    className="w-7 h-7 flex items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-300 transition-colors"
                    title="Edit"
                  >
                    <Pencil className="w-3 h-3" />
                  </button>
                  <button
                    onClick={() => { setItemToDelete(i); setIsDeleteModalOpen(true); }}
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30 dark:hover:text-red-400"
                    title="Delete"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          ); })
        ) : (
          <p className="text-slate-400 text-sm font-medium py-4 text-center md:col-span-2">No education records found.</p>
        )}
      </div>

      {showEduForm && (
        <div className="flex flex-col gap-6 rounded-md border border-dashed border-blue-200 bg-blue-50/30 p-4 sm:p-6 dark:border-blue-900/60 dark:bg-blue-950/10 mt-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
            {editingEduIdx !== null ? "Edit Education Entry" : "Add Education Entry"}
          </h3>

          <div className="flex flex-col gap-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="flex flex-col gap-2">
                <label className={labelClass}>Degree / Field of Study</label>
                <input
                  className={inputClass}
                  value={eduDegree}
                  onChange={(e) => setEduDegree(e.target.value)}
                  placeholder="e.g. B.Tech in Computer Science"
                />
              </div>
              <div className="flex flex-col gap-2">
                <label className={labelClass}>School / University</label>
                <input
                  className={inputClass}
                  value={eduSchool}
                  onChange={(e) => setEduSchool(e.target.value)}
                  placeholder="e.g. JNTU Hyderabad"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="flex flex-col gap-2">
                <label className={labelClass}>Start Year</label>
                <ModernDatePicker
                  selected={eduStartYear ? new Date(Number(eduStartYear), 0, 1) : undefined}
                  onSelect={(date: Date) => setEduStartYear(String(date.getFullYear()))}
                  placeholder="e.g. 2015"
                  viewType="year-only"
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>
              <div className="flex flex-col gap-2">
                <label className={labelClass}>End Year (or Expected)</label>
                <ModernDatePicker
                  selected={eduEndYear ? new Date(Number(eduEndYear), 0, 1) : undefined}
                  onSelect={(date: Date) => setEduEndYear(String(date.getFullYear()))}
                  placeholder="e.g. 2019"
                  viewType="year-only"
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row justify-end items-stretch sm:items-center gap-3 pt-2">
            <button
              onClick={() => {
                setShowEduForm(false);
                setEditingEduIdx(null);
                clearEduForm();
              }}
              className={secondaryButtonClass}
            >
              Cancel
            </button>
            <button
              onClick={handleSaveEducation}
              disabled={savingEducation}
              className={primaryButtonClass}
            >
              {savingEducation ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              Save Education
            </button>
          </div>
        </div>
      )}
      
      <ConfirmationModal
        isOpen={isDeleteModalOpen}
        onConfirm={executeDeleteEducation}
        onCancel={() => { setIsDeleteModalOpen(false); setItemToDelete(null); }}
        title="Delete Education"
        message="Are you sure you want to delete this education entry?"
        confirmLabel="Delete"
        cancelLabel="Cancel"
        type="danger"
        isLoading={savingEducation}
      />
    </div>
  );
}
