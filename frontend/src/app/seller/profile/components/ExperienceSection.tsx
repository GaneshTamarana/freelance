"use client";

import React, { useState } from "react";
import { Plus, Pencil, Trash2, Loader2, Save } from "lucide-react";
import { ModernDatePicker } from "@/components/ui/ModernDatePicker";
import { freelanceApi } from "@/lib/freelance-api";
import { toast } from "sonner";
import ConfirmationModal from "@/components/ui/ConfirmationModal";

interface ExperienceEntry {
  role: string;
  company: string;
  period?: string;
  startDate?: string;
  endDate?: string;
  isPresent?: boolean;
  desc: string;
  title?: string;
}

interface ExperienceSectionProps {
  experience: ExperienceEntry[];
  onUpdate?: (updatedList: ExperienceEntry[]) => void;
  readOnly?: boolean;
}

export default function ExperienceSection({ experience, onUpdate, readOnly = false }: ExperienceSectionProps) {
  const [showExpForm, setShowExpForm] = useState(false);
  const [editingExpIdx, setEditingExpIdx] = useState<number | null>(null);
  const [itemToDelete, setItemToDelete] = useState<number | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  const [expRole, setExpRole] = useState("");
  const [expCompany, setExpCompany] = useState("");
  const [expStartDate, setExpStartDate] = useState("");
  const [expEndDate, setExpEndDate] = useState("");
  const [expIsPresent, setExpIsPresent] = useState(false);
  const [expDesc, setExpDesc] = useState("");
  const [savingExperience, setSavingExperience] = useState(false);

  const sectionTitleClass = "text-lg sm:text-xl font-bold text-slate-900 dark:text-zinc-100 tracking-tight";
  const labelClass = "text-xs font-bold text-slate-600 dark:text-zinc-400 uppercase tracking-wider";
  const inputClass = "w-full h-11 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-900 placeholder:text-slate-400 outline-none transition-all focus:border-blue-500 focus:ring-4 focus:ring-blue-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:placeholder:text-zinc-500 dark:focus:ring-blue-950/40";
  const actionButtonClass = "inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-slate-200 px-3 text-xs font-bold text-slate-900 transition-colors hover:bg-slate-50 dark:border-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-900 cursor-pointer";
  const primaryButtonClass = "inline-flex h-10 items-center justify-center gap-1.5 rounded-md bg-blue-600 px-5 text-xs sm:text-sm font-bold text-white shadow-sm transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer";
  const secondaryButtonClass = "inline-flex h-10 items-center justify-center rounded-md border border-slate-200 px-4 text-xs sm:text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900 cursor-pointer";

  const clearExpForm = () => {
    setExpRole("");
    setExpCompany("");
    setExpStartDate("");
    setExpEndDate("");
    setExpIsPresent(false);
    setExpDesc("");
  };

  const handleStartEditExp = (exp: any, idx: number) => {
    setEditingExpIdx(idx);
    setExpRole(exp.role || exp.title || "");
    setExpCompany(exp.company || "");
    setExpDesc(exp.desc || "");
    if (exp.period) {
      const parts = exp.period.split(" - ");
      setExpStartDate(parts[0] || "");
      if (parts[1] === "Present") {
        setExpIsPresent(true);
        setExpEndDate("");
      } else {
        setExpIsPresent(false);
        setExpEndDate(parts[1] || "");
      }
    } else {
      setExpStartDate(exp.startDate || "");
      setExpEndDate(exp.endDate || "");
      setExpIsPresent(!!exp.isPresent);
    }
    setShowExpForm(true);
  };

  const handleSaveExperience = async () => {
    if (!expRole.trim() || !expCompany.trim()) {
      toast.error("Role and Company are required");
      return;
    }

    try {
      setSavingExperience(true);
      const newEntry = {
        role: expRole,
        company: expCompany,
        startDate: expStartDate,
        endDate: expEndDate,
        isPresent: expIsPresent,
        period: `${expStartDate} - ${expIsPresent ? 'Present' : expEndDate}`,
        desc: expDesc,
      };

      const updatedList = [...experience];
      if (editingExpIdx !== null) {
        updatedList[editingExpIdx] = newEntry;
      } else {
        updatedList.push(newEntry);
      }

      await freelanceApi.updateMyProfile({ experience: updatedList });
      onUpdate?.(updatedList);
      toast.success(editingExpIdx !== null ? "Experience updated!" : "Experience added!");
      setShowExpForm(false);
      setEditingExpIdx(null);
      clearExpForm();
    } catch {
      toast.error("Failed to save experience entry");
    } finally {
      setSavingExperience(false);
    }
  };

  const executeDeleteExperience = async () => {
    if (itemToDelete === null) return;
    try {
      setSavingExperience(true);
      const updatedList = experience.filter((_, idx) => idx !== itemToDelete);
      await freelanceApi.updateMyProfile({ experience: updatedList });
      onUpdate?.(updatedList);
      toast.success("Experience removed!");
    } catch {
      toast.error("Failed to remove experience");
    } finally {
      setSavingExperience(false);
      setIsDeleteModalOpen(false);
      setItemToDelete(null);
    }
  };

  const renderExpForm = () => (
    <div className="flex flex-col gap-6 rounded-xl border border-dashed border-blue-300 dark:border-blue-900 bg-blue-50/40 dark:bg-blue-950/20 p-4 sm:p-6 my-4 animate-in fade-in slide-in-from-top-2">
      <h3 className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
        {editingExpIdx !== null ? "Edit Position" : "Add Position"}
      </h3>
      
      <div className="flex flex-col gap-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="flex flex-col gap-2">
            <label className={labelClass}>Job Title</label>
            <input 
              className={inputClass}
              value={expRole}
              onChange={(e) => setExpRole(e.target.value)}
              placeholder="e.g. Senior Designer"
            />
          </div>
          <div className="flex flex-col gap-2">
            <label className={labelClass}>Company Name</label>
            <input 
              className={inputClass}
              value={expCompany}
              onChange={(e) => setExpCompany(e.target.value)}
              placeholder="e.g. Google"
            />
          </div>
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div className="flex flex-col gap-2">
            <label className={labelClass}>Start Date</label>
            <ModernDatePicker
              selected={expStartDate ? (() => {
                const parsed = Date.parse(expStartDate);
                return isNaN(parsed) ? undefined : new Date(parsed);
              })() : undefined}
              onSelect={(date: Date) => {
                const month = String(date.getMonth() + 1).padStart(2, '0');
                const day = String(date.getDate()).padStart(2, '0');
                const year = date.getFullYear();
                setExpStartDate(`${month}/${day}/${year}`);
              }}
              placeholder="e.g. Start Date"
              className={`${inputClass} font-mono tabular-nums`}
            />
          </div>
          <div className="flex flex-col gap-2">
            <label className={labelClass}>End Date</label>
            <ModernDatePicker
              selected={expEndDate ? (() => {
                const parsed = Date.parse(expEndDate);
                return isNaN(parsed) ? undefined : new Date(parsed);
              })() : undefined}
              onSelect={(date: Date) => {
                const month = String(date.getMonth() + 1).padStart(2, '0');
                const day = String(date.getDate()).padStart(2, '0');
                const year = date.getFullYear();
                setExpEndDate(`${month}/${day}/${year}`);
              }}
              placeholder="e.g. End Date"
              className={`${inputClass} font-mono tabular-nums`}
              disabled={expIsPresent}
            />
          </div>
        </div>

        <div className="flex items-center gap-2">
          <input
            type="checkbox"
            id="expIsPresent"
            checked={expIsPresent}
            onChange={(e) => setExpIsPresent(e.target.checked)}
            className="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500"
          />
          <label htmlFor="expIsPresent" className="text-xs font-semibold text-slate-700 dark:text-zinc-300">
            I currently work here
          </label>
        </div>

        <div className="flex flex-col gap-2">
          <label className={labelClass}>Description</label>
          <textarea 
            rows={4}
            className={`${inputClass} h-24 resize-none leading-relaxed`}
            value={expDesc}
            onChange={(e) => setExpDesc(e.target.value)}
            placeholder="Describe your responsibilities, key achievements, and tools used..."
          />
        </div>
      </div>
      
      <div className="flex justify-end gap-3 pt-2">
        <button 
          onClick={() => {
            setShowExpForm(false);
            setEditingExpIdx(null);
            clearExpForm();
          }}
          className={secondaryButtonClass}
        >
          Cancel
        </button>
        <button 
          onClick={handleSaveExperience}
          disabled={savingExperience}
          className={primaryButtonClass}
        >
          {savingExperience ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
          Save Experience
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col gap-6 w-full">
      <div className="flex justify-between items-center gap-4 mb-0">
        <h2 className={sectionTitleClass}>Experience</h2>
        {!readOnly && !showExpForm && (
          <button 
            onClick={() => {
              clearExpForm();
              setEditingExpIdx(null);
              setShowExpForm(true);
            }}
            className={actionButtonClass}
          >
            <Plus className="w-3.5 h-3.5" /> Add New
          </button>
        )}
      </div>

      {!readOnly && showExpForm && editingExpIdx === null && renderExpForm()}

      <div className="w-full my-2 pl-4 sm:pl-6 relative">
        {experience.length > 0 ? (
          <div className="relative border-l-2 border-slate-200 dark:border-zinc-800 space-y-8 pl-6 sm:pl-8 py-2 ml-2">
            {experience.map((exp: any, i: number) => (
              <div key={i} className="relative group/item">
                <div className="absolute -left-[31px] sm:-left-[39px] top-1.5 w-4 h-4 rounded-full bg-[#0066FF] ring-4 ring-white dark:ring-zinc-950 shadow-xs flex items-center justify-center">
                  <span className="w-1.5 h-1.5 rounded-full bg-white" />
                </div>

                <div className="flex flex-col flex-1 min-w-0">
                  <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2 w-full">
                    <div>
                      <h4 className="text-base font-bold text-slate-900 dark:text-zinc-100 tracking-tight">{exp.role || exp.title}</h4>
                      <span className="text-sm font-bold text-[#0066FF] dark:text-[#3385FF] mt-0.5 block">{exp.company}</span>
                      <span className="font-mono tabular-nums text-xs font-semibold text-slate-500 dark:text-zinc-400 mt-1 block">
                        {exp.period || (exp.startDate ? `${exp.startDate} - ${exp.isPresent ? 'Present' : exp.endDate}` : '')}
                      </span>
                    </div>

                    {!readOnly && (
                      <div className="flex items-center gap-1.5 sm:opacity-0 group-hover/item:opacity-100 transition-opacity shrink-0">
                        <button 
                          onClick={() => handleStartEditExp(exp, i)}
                          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-300"
                          title="Edit"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button 
                          onClick={() => { setItemToDelete(i); setIsDeleteModalOpen(true); }}
                          className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-950/30 dark:hover:text-red-400"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    )}
                  </div>

                  {exp.desc && (
                    <p className="text-sm font-medium text-slate-600 dark:text-zinc-400 leading-relaxed mt-2.5 whitespace-pre-line max-w-3xl">
                      {exp.desc}
                    </p>
                  )}

                  {/* Render Edit Form INLINE directly under this specific experience item */}
                  {showExpForm && editingExpIdx === i && renderExpForm()}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-slate-400 text-sm font-medium text-center py-8">No experience records found.</p>
        )}
      </div>

      <ConfirmationModal
        isOpen={isDeleteModalOpen}
        onConfirm={executeDeleteExperience}
        onCancel={() => { setIsDeleteModalOpen(false); setItemToDelete(null); }}
        title="Delete Experience"
        message="Are you sure you want to delete this experience entry?"
        confirmLabel="Delete"
        cancelLabel="Cancel"
        type="danger"
        isLoading={savingExperience}
      />
    </div>
  );
}
