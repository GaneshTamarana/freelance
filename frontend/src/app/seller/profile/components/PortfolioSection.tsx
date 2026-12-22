"use client";

import React, { useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { Pencil, Trash2, Loader2, X, ExternalLink, FolderKanban, Plus, ChevronRight, Camera, Save, Sparkles } from "lucide-react";
import { freelanceApi } from "@/lib/freelance-api";
import { uploadFile } from "@/lib/upload-utils";
import { toast } from "sonner";
import ConfirmationModal from "@/components/ui/ConfirmationModal";

interface PortfolioSectionProps {
  portfolio: any[];
  onRefresh?: () => Promise<void>;
  readOnly?: boolean;
  sellerId?: string;
}

export default function PortfolioSection({ portfolio, onRefresh, readOnly = false, sellerId }: PortfolioSectionProps) {
  const router = useRouter();
  const params = useParams();
  const resolvedSellerId = sellerId || (params?.id as string) || (typeof params?.id === 'string' ? params.id : Array.isArray(params?.id) ? params.id[0] : "");
  const [isManagingPortfolio, setIsManagingPortfolio] = useState(false);
  const [editingPortfolioIdx, setEditingPortfolioIdx] = useState<number | null>(null);
  const [itemToDelete, setItemToDelete] = useState<string | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  const [newPortTitle, setNewPortTitle] = useState("");
  const [newPortDesc, setNewPortDesc] = useState("");
  const [newPortImageUrl, setNewPortImageUrl] = useState("");
  const [newPortLink, setNewPortLink] = useState("");
  const [newPortCategory, setNewPortCategory] = useState("");

  const [uploadingPortImage, setUploadingPortImage] = useState(false);
  const [savingPortfolio, setSavingPortfolio] = useState(false);
  const labelClass = "text-xs font-bold text-slate-600 dark:text-zinc-400 uppercase tracking-wider";
  const inputClass = "w-full h-11 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-900 placeholder:text-slate-400 outline-none transition-all focus:border-blue-500 focus:ring-4 focus:ring-blue-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:placeholder:text-zinc-500 dark:focus:ring-blue-950/40";
  const actionButtonClass = "inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-slate-200 px-3 text-xs font-bold text-slate-900 transition-colors hover:bg-slate-50 dark:border-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-900 cursor-pointer";
  const primaryButtonClass = "inline-flex h-10 items-center justify-center gap-1.5 rounded-md bg-blue-600 px-5 text-xs sm:text-sm font-bold text-white shadow-sm transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer";
  const secondaryButtonClass = "inline-flex h-10 items-center justify-center rounded-md border border-slate-200 px-4 text-xs sm:text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900 cursor-pointer";

  const clearPortfolioForm = () => {
    setNewPortTitle("");
    setNewPortDesc("");
    setNewPortImageUrl("");
    setNewPortLink("");
    setNewPortCategory("");
  };

  const handleStartEditPortfolio = (item: any, idx: number) => {
    setEditingPortfolioIdx(idx);
    setNewPortTitle(item.title || "");
    setNewPortDesc(item.description || "");
    setNewPortImageUrl(item.imageUrl || item.image || "");
    setNewPortLink(item.projectUrl || item.price || "");
    setNewPortCategory(item.category || "");
  };

  const handleSavePortfolioItem = async () => {
    if (!newPortTitle.trim() || !newPortCategory.trim()) {
      toast.error("Title and Category are required");
      return;
    }
    if (!onRefresh) return;
    try {
      setSavingPortfolio(true);
      const newItem = {
        title: newPortTitle,
        description: newPortDesc,
        imageUrl: newPortImageUrl,
        projectUrl: newPortLink,
        category: newPortCategory,
      };

      if (editingPortfolioIdx !== null) {
        const existingItem = portfolio[editingPortfolioIdx];
        const itemId = existingItem._id || existingItem.id;
        if (itemId) {
          await freelanceApi.updatePortfolioItem(itemId, newItem);
        } else {
          throw new Error("Portfolio item ID is missing");
        }
      } else {
        await freelanceApi.addPortfolioItem(newItem);
      }

      toast.success(editingPortfolioIdx !== null ? "Portfolio item updated" : "Portfolio item added");
      setIsManagingPortfolio(false);
      setEditingPortfolioIdx(null);
      clearPortfolioForm();
      await onRefresh();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || "Failed to save portfolio item");
    } finally {
      setSavingPortfolio(false);
    }
  };

  const executeDeletePortfolioItem = async () => {
    if (!itemToDelete) return;
    try {
      setSavingPortfolio(true);
      await freelanceApi.removePortfolioItem(itemToDelete);
      toast.success("Portfolio item removed");
      await onRefresh?.();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || err?.message || "Failed to remove portfolio item");
    } finally {
      setSavingPortfolio(false);
      setIsDeleteModalOpen(false);
      setItemToDelete(null);
    }
  };

  return (
    <div className="flex flex-col gap-6 w-full">
      <div className="flex justify-between items-center mb-0">
        <h2 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-zinc-100 tracking-tight">Portfolio</h2>
        {!readOnly && !isManagingPortfolio && (
          <button
            onClick={() => setIsManagingPortfolio(true)}
            className={actionButtonClass}
          >
            <Pencil className="w-3.5 h-3.5" /> Manage
          </button>
        )}
      </div>

      {isManagingPortfolio ? (
        <div className="flex flex-col gap-6 rounded-md border border-dashed border-blue-200 bg-blue-50/30 p-4 sm:p-6 dark:border-blue-900/60 dark:bg-blue-950/10 w-full self-stretch">
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-[13.5px]">
              <div className="w-11 h-11 bg-blue-50 rounded-md flex items-center justify-center shrink-0">
                <FolderKanban className="w-[22.5px] h-[22.5px] text-[#0066FF]" />
              </div>

              <h3 className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                Manage Portfolio
              </h3>
            </div>

            {/* Right: Close */}
            <button
              onClick={() => {
                setIsManagingPortfolio(false);
                setEditingPortfolioIdx(null);
                clearPortfolioForm();
              }}
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:text-zinc-500 dark:hover:bg-rose-950/30 dark:hover:text-rose-400"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex flex-col gap-3 my-4">
            {portfolio?.map((item: any, idx: number) => (
              <div key={item._id || idx} className="bg-white border border-slate-200/80 rounded-md p-3 flex justify-between items-center gap-4 dark:border-zinc-800 dark:bg-zinc-950">
                <div className="flex items-center gap-3 min-w-0">
                  <img src={item.imageUrl || item.image || "https://images.unsplash.com/photo-1551288049-bebda4e38f71?q=80&w=100&auto=format&fit=crop"} alt={item.title} className="w-10 h-10 rounded-md object-cover shrink-0" />
                  <div className="flex flex-col min-w-0 p-2">
                    <span className="font-bold text-slate-800 text-sm truncate mb-1.5">{item.title}</span>
                    <span className="text-slate-450 text-xs font-semibold">{item.category}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => handleStartEditPortfolio(item, idx)}
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-blue-50 hover:text-blue-600 dark:text-zinc-500 dark:hover:bg-blue-950/40 dark:hover:text-blue-400"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => { setItemToDelete(item._id || item.id); setIsDeleteModalOpen(true); }}
                    className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:text-zinc-500 dark:hover:bg-rose-950/30 dark:hover:text-rose-400"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-3">
            <h4 className="font-bold text-slate-900 text-base mb-2">
              {editingPortfolioIdx !== null ? "Edit Portfolio Item" : "Add Portfolio Item"}
            </h4>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
              <div className="flex flex-col gap-1.5">
                <label className={labelClass}>Project Title</label>
                <input
                  className={inputClass}
                  value={newPortTitle}
                  onChange={(e) => setNewPortTitle(e.target.value)}
                  placeholder="e.g. E-Commerce Website"
                />
              </div>
              <div className="flex flex-col gap-1.5">
                <label className={labelClass}>Project Category</label>
                <input
                  className={inputClass}
                  value={newPortCategory}
                  onChange={(e) => setNewPortCategory(e.target.value)}
                  placeholder="e.g. Design, Web Development"
                />
              </div>
            </div>

            <div className="flex flex-col gap-1.5 mb-4">
              <label className={labelClass}>Description</label>
              <textarea
                rows={3}
                className={`${inputClass} min-h-[96px] resize-none leading-relaxed`}
                value={newPortDesc}
                onChange={(e) => setNewPortDesc(e.target.value)}
                placeholder="Describe the work you did..."
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-4">
              <div className="flex flex-col gap-1.5">
                <label className={labelClass}>Project Image (Upload or URL)</label>
                <div className="flex gap-2">
                  <input
                    className={`${inputClass} flex-1`}
                    value={newPortImageUrl}
                    onChange={(e) => setNewPortImageUrl(e.target.value)}
                    placeholder="Image URL"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const input = document.createElement('input');
                      input.type = 'file';
                      input.accept = 'image/*';
                      input.onchange = async (e: any) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        try {
                          setUploadingPortImage(true);
                          const url = await uploadFile(file);
                          setNewPortImageUrl(url.secure_url);
                          toast.success("Image uploaded successfully!");
                        } catch {
                          toast.error("Failed to upload image");
                        } finally {
                          setUploadingPortImage(false);
                        }
                      };
                      input.click();
                    }}
                    disabled={uploadingPortImage}
                    className="inline-flex h-11 items-center justify-center gap-1.5 rounded-md border border-slate-200 bg-white px-4 text-xs font-bold text-slate-900 transition-colors hover:bg-slate-50 dark:border-zinc-800 dark:bg-zinc-950 dark:text-zinc-100 dark:hover:bg-zinc-900 cursor-pointer"
                  >
                    {uploadingPortImage ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Camera className="w-3.5 h-3.5" />}
                    Upload
                  </button>
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                <label className={labelClass}>Project Link</label>
                <input
                  className={inputClass}
                  value={newPortLink}
                  onChange={(e) => setNewPortLink(e.target.value)}
                  placeholder="e.g. https://myproject.com"
                />
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row justify-end items-stretch sm:items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setIsManagingPortfolio(false);
                  setEditingPortfolioIdx(null);
                  clearPortfolioForm();
                }}
                className={secondaryButtonClass}
              >
                Close
              </button>
              {editingPortfolioIdx !== null && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingPortfolioIdx(null);
                    clearPortfolioForm();
                  }}
                  className={secondaryButtonClass}
                >
                  Cancel Edit
                </button>
              )}
              <button
                type="button"
                onClick={handleSavePortfolioItem}
                disabled={savingPortfolio}
                className={primaryButtonClass}
              >
                {savingPortfolio ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                {editingPortfolioIdx !== null ? "Update Item" : "Add"}
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 lg:gap-[38.04px] w-full">
          {portfolio?.length > 0 ? (
            portfolio.map((item: any, i: number) => {
              const displayImage = item.imageUrl || item.image || "https://images.unsplash.com/photo-1551288049-bebda4e38f71?q=80&w=600&auto=format&fit=crop";
              const displayUrl = item.projectUrl || item.link;
              const categoryText = (item.category || item.tag || "PROJECT").toUpperCase();
              const skillsArr = item.skills || item.tags || [];
              const itemId = item._id || item.id || `${i}`;

              const handleProjectClick = () => {
                if (readOnly) {
                  if (resolvedSellerId) {
                    router.push(`/profile/seller/${resolvedSellerId}/portfolio/${itemId}`);
                  }
                  return;
                }
                router.push(`/seller/portfolio-project/${itemId}`);
              };

              return (
                <div
                  key={itemId}
                  onClick={handleProjectClick}
                  className="group flex w-full cursor-pointer flex-col overflow-hidden rounded-xl border border-slate-200/80 bg-white shadow-2xs transition-all duration-300 hover:-translate-y-0.5 hover:shadow-md dark:border-zinc-800 dark:bg-zinc-900"
                >
                  {/* Project Image */}
                  <div className="relative h-[210px] w-full overflow-hidden bg-slate-100 dark:bg-zinc-800">
                    <img
                      src={displayImage}
                      alt={item.title}
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                    />

                    {/* Category Badge */}
                    <div className="absolute left-3 top-3 rounded-md border border-white/20 bg-slate-900/85 backdrop-blur-md px-2.5 py-1 shadow-xs">
                      <span className="font-plus-jakarta text-xs font-bold uppercase tracking-wider text-white">
                        {categoryText}
                      </span>
                    </div>
                  </div>

                  {/* Content */}
                  <div className="flex flex-1 flex-col p-4 justify-between">
                    <div>
                      {/* Title */}
                      <h3 className="font-plus-jakarta line-clamp-2 text-sm font-bold text-slate-900 transition-colors group-hover:text-blue-600 dark:text-zinc-100 dark:group-hover:text-blue-400 sm:text-base">
                        {item.title}
                      </h3>

                      {/* Description */}
                      {item.description && (
                        <p className="mt-2 line-clamp-3 font-plus-jakarta text-sm font-medium leading-5 text-slate-500 dark:text-zinc-400">
                          {item.description}
                        </p>
                      )}

                      {/* Skills */}
                      {skillsArr.length > 0 && (
                        <div className="mt-3.5 flex flex-wrap gap-1.5">
                          {skillsArr.slice(0, 4).map((skill: string) => (
                            <span
                              key={skill}
                              className="rounded-md bg-blue-50 px-2.5 py-1 font-plus-jakarta text-xs font-bold text-blue-600 dark:bg-blue-950/40 dark:text-blue-400"
                            >
                              {skill}
                            </span>
                          ))}
                          {skillsArr.length > 4 && (
                            <span className="rounded-md bg-slate-100 dark:bg-zinc-800 px-2 py-1 text-xs font-semibold text-slate-500 dark:text-zinc-400">
                              +{skillsArr.length - 4}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Footer */}
                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 dark:border-zinc-800 pt-3">
                      <span className="text-xs font-bold text-blue-600 dark:text-blue-400 group-hover:underline flex items-center gap-1">
                        <span>View Project Details</span>
                        <ChevronRight size={13} />
                      </span>

                      {displayUrl && (
                        <a
                          href={displayUrl.startsWith("http") ? displayUrl : `https://${displayUrl}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="flex items-center gap-1 text-xs font-semibold text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 transition-colors"
                          title="Open live website in new tab"
                        >
                          <ExternalLink size={13} />
                          <span>Live Demo</span>
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <div className="col-span-2 flex flex-col items-center justify-center py-10 text-center">
              <div className="mb-3 flex h-15 w-15 items-center justify-center rounded-full bg-blue-100">
                <Sparkles className="h-8 w-8 text-blue-500" />
              </div>

              <p className="text-[15.5px] leading-[22px] font-medium text-[#575E70]">
                No portfolio items added yet.
              </p>

              <p className="mt-1 text-[13px] text-slate-400">
                Use the <span className="font-medium text-slate-500">Manage</span> button to add projects.
              </p>
            </div>
          )}
        </div>
      )}
      <ConfirmationModal
        isOpen={isDeleteModalOpen}
        onConfirm={executeDeletePortfolioItem}
        onCancel={() => { setIsDeleteModalOpen(false); setItemToDelete(null); }}
        title="Delete Portfolio Item"
        message="Are you sure you want to remove this portfolio item?"
        confirmLabel="Delete"
        cancelLabel="Cancel"
        type="danger"
        isLoading={savingPortfolio}
      />
    </div>
  );
}
