"use client";

import React, { useState } from "react";
import { Plus, Award, Pencil, Trash2, Loader2, Save, CalendarDays, Check } from "lucide-react";
import { ModernDatePicker } from "@/components/ui/ModernDatePicker";
import { freelanceApi } from "@/lib/freelance-api";
import { toast } from "sonner";
import ConfirmationModal from "@/components/ui/ConfirmationModal";

interface CertificateEntry {
  title?: string;
  issuer?: string;
  name?: string;
  organization?: string;
  issueDate?: string;
  year?: string;
}

interface CertificatesSectionProps {
  certifications: CertificateEntry[];
  onUpdate?: (updatedList: CertificateEntry[]) => void;
  readOnly?: boolean;
}

export default function CertificatesSection({ certifications, onUpdate, readOnly = false }: CertificatesSectionProps) {
  const [showCertForm, setShowCertForm] = useState(false);
  const [editingCertIdx, setEditingCertIdx] = useState<number | null>(null);
  const [itemToDelete, setItemToDelete] = useState<number | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  const [certName, setCertName] = useState("");
  const [certOrg, setCertOrg] = useState("");
  const [certIssueDate, setCertIssueDate] = useState("");
  const [savingCert, setSavingCert] = useState(false);

  const sectionTitleClass = "text-lg sm:text-xl font-bold text-slate-900 dark:text-zinc-100 tracking-tight";
  const labelClass = "text-xs font-bold text-slate-600 dark:text-zinc-400 uppercase tracking-wider";
  const inputClass = "w-full h-11 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-900 placeholder:text-slate-400 outline-none transition-all focus:border-blue-500 focus:ring-4 focus:ring-blue-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:placeholder:text-zinc-500 dark:focus:ring-blue-950/40";
  const actionButtonClass = "inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-slate-200 px-3 text-xs font-bold text-slate-900 transition-colors hover:bg-slate-50 dark:border-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-900 cursor-pointer";
  const primaryButtonClass = "inline-flex h-10 items-center justify-center gap-1.5 rounded-md bg-blue-600 px-5 text-xs sm:text-sm font-bold text-white shadow-sm transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer";
  const secondaryButtonClass = "inline-flex h-10 items-center justify-center rounded-md border border-slate-200 px-4 text-xs sm:text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900 cursor-pointer";

  const clearCertForm = () => {
    setCertName("");
    setCertOrg("");
    setCertIssueDate("");
  };

  const handleStartEditCert = (cert: any, idx: number) => {
    setEditingCertIdx(idx);
    setCertName(cert.title || cert.name || "");
    setCertOrg(cert.issuer || cert.organization || "");
    setCertIssueDate(cert.issueDate || cert.year || "");
    setShowCertForm(true);
  };

  const handleSaveCertificate = async () => {
    if (!certName.trim() || !certOrg.trim()) {
      toast.error("Certificate name and issuing organization are required");
      return;
    }
    const newEntry = {
      title: certName.trim(),
      issuer: certOrg.trim(),
      issueDate: certIssueDate.trim(),
      name: certName.trim(),
      organization: certOrg.trim(),
      year: certIssueDate.trim()
    };

    const updatedList = [...certifications];
    if (editingCertIdx !== null) {
      updatedList[editingCertIdx] = newEntry;
    } else {
      updatedList.push(newEntry);
    }

    try {
      setSavingCert(true);
      await freelanceApi.updateMyProfile({ certifications: updatedList });
      onUpdate?.(updatedList);
      setShowCertForm(false);
      setEditingCertIdx(null);
      clearCertForm();
      toast.success("Certificate saved!");
    } catch {
      toast.error("Failed to save certificate");
    } finally {
      setSavingCert(false);
    }
  };

  const executeDeleteCertificate = async () => {
    if (itemToDelete === null) return;
    const updatedList = certifications.filter((_, i) => i !== itemToDelete);
    try {
      setSavingCert(true);
      await freelanceApi.updateMyProfile({ certifications: updatedList });
      onUpdate?.(updatedList);
      toast.success("Certificate removed!");
    } catch {
      toast.error("Failed to remove certificate");
    } finally {
      setSavingCert(false);
      setIsDeleteModalOpen(false);
      setItemToDelete(null);
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full">
      <div className="flex justify-between items-center gap-4 mb-0">
        <h2 className={sectionTitleClass}>Certificates</h2>
        {!readOnly && !showCertForm && (
          <button
            onClick={() => {
              clearCertForm();
              setEditingCertIdx(null);
              setShowCertForm(true);
            }}
            className={actionButtonClass}
          >
            <Plus className="w-3.5 h-3.5" /> Add New
          </button>
        )}
      </div>

      <div className="grid w-full grid-cols-1 gap-[17.72px] sm:grid-cols-2">
        {certifications.length > 0 ? (
          certifications.map((cert: any, i: number) => (
            <div
              key={i}
              className="group relative flex h-[86px] items-center rounded-[8px] border border-[#E2E5EA] bg-[#F3F4F54D] px-[17px] py-[16px] transition-all duration-200 hover:border-slate-300"
            >
              {/* Certificate Icon */}
              <div className="flex h-[50px] w-[50px] shrink-0 items-center justify-center rounded-[8px] bg-[#EEF3FB]">
                <Award className="h-[22px] w-[22px] text-[#0066FF]" />
              </div>

              {/* Details */}
              <div className="ml-[17px] min-w-0 flex-1">
                <h4 className="truncate text-[14px] font-bold leading-[22px] text-[#202124] mb-2">
                  {cert.title || cert.name}
                </h4>

                <p className="mt-[2px] truncate text-[13px] font-normal leading-[22px] text-[#5F687A]">
                  {cert.issuer || cert.organization}
                </p>
              </div>

              {/* Actions */}
              {!readOnly && (
                <div className="ml-2 flex shrink-0 items-center gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                  <button
                    onClick={() => handleStartEditCert(cert, i)}
                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600"
                    title="Edit"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                  </button>

                  <button
                    onClick={() => { setItemToDelete(i); setIsDeleteModalOpen(true); }}
                    className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                    title="Delete"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
            </div>
          ))
        ) : (
          <p className="text-slate-400 text-sm font-medium py-4 text-center sm:col-span-2">No certificates found.</p>
        )}
      </div>

      {showCertForm && (
        <div className="flex flex-col gap-6 rounded-md border border-dashed border-blue-200 bg-blue-50/30 p-4 sm:p-6 dark:border-blue-900/60 dark:bg-blue-950/10 mt-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
            {editingCertIdx !== null ? "Edit Certificate" : "Add Certificate"}
          </h3>

          <div className="flex flex-col gap-6">
            <div className="flex flex-col gap-2">
              <label className={labelClass}>Certificate Name</label>
              <input
                className={inputClass}
                value={certName}
                onChange={(e) => setCertName(e.target.value)}
                placeholder="e.g. Google UX Design Professional"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="flex flex-col gap-2">
                <label className={labelClass}>Issuing Organization</label>
                <input
                  className={inputClass}
                  value={certOrg}
                  onChange={(e) => setCertOrg(e.target.value)}
                  placeholder="e.g. Coursera"
                />
              </div>
              <div className="flex flex-col gap-2">
                <label className={labelClass}>Issue Date / Year</label>
                <ModernDatePicker
                  selected={certIssueDate ? (() => {
                    const cleanDate = certIssueDate.replace(/^Issued\s+/i, "").trim();
                    const parsed = Date.parse(cleanDate);
                    return isNaN(parsed) ? undefined : new Date(parsed);
                  })() : undefined}
                  onSelect={(date: Date) => {
                    const month = String(date.getMonth() + 1).padStart(2, '0');
                    const day = String(date.getDate()).padStart(2, '0');
                    const year = date.getFullYear();
                    setCertIssueDate(`${month}/${day}/${year}`);
                  }}
                  placeholder="e.g. Issued Jan 2022"
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col-reverse sm:flex-row justify-end items-stretch sm:items-center gap-3 pt-2">
            <button
              onClick={() => {
                setShowCertForm(false);
                setEditingCertIdx(null);
                clearCertForm();
              }}
              className={secondaryButtonClass}
            >
              Cancel
            </button>
            <button
              onClick={handleSaveCertificate}
              disabled={savingCert}
              className={primaryButtonClass}
            >
              {savingCert ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              Save Certificate
            </button>
          </div>
        </div>
      )}

      <ConfirmationModal
        isOpen={isDeleteModalOpen}
        onConfirm={executeDeleteCertificate}
        onCancel={() => { setIsDeleteModalOpen(false); setItemToDelete(null); }}
        title="Delete Certificate"
        message="Are you sure you want to delete this certificate?"
        confirmLabel="Delete"
        cancelLabel="Cancel"
        type="danger"
        isLoading={savingCert}
      />
    </div>
  );
}
