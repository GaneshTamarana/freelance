"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  MapPin,
  Clock,
  ChevronDown,
  BadgeCheck,
  Camera,
  Loader2,
  Share2,
  Pencil,
  X,
  Save,
  MoreVertical
} from "lucide-react";
import { freelanceApi } from "@/lib/freelance-api";
import { uploadFile } from "@/lib/upload-utils";
import { toast } from "sonner";
import { useSession } from "next-auth/react";
import ProfileVisibilitySection from "./ProfileVisibilitySection";
import ShareModal from "@/components/Common/ShareModal";

interface HeroSectionProps {
  personal: {
    name: string;
    title: string;
    location: string;
    email: string;
    avatar: string;
    phone: string;
    dob: string;
    gender: string;
    timezone: string;

    workStatus: boolean;
    createdAt?: string;
  };
  skills?: any[];
  languages?: any[];
  onRefresh?: () => Promise<void>;
  showLocation?: boolean;
  showLocalTime?: boolean;
  showSkillsState?: boolean;
  showWorkHistoryState?: boolean;
  onToggleLocation?: () => void;
  onToggleLocalTime?: () => void;
  onToggleSkills?: () => void;
  onToggleWorkHistory?: () => void;
  readOnly?: boolean;
  isOwnProfile?: boolean;
  onOpenMessageModal?: () => void;
  onHireMe?: () => void;
}

export default function HeroSection({
  personal,
  skills = [],
  languages = [],
  onRefresh,
  showLocation = true,
  showLocalTime = true,
  showSkillsState = true,
  showWorkHistoryState = true,
  onToggleLocation,
  onToggleLocalTime,
  onToggleSkills,
  onToggleWorkHistory,
  readOnly = false,
  isOwnProfile = false,
  onOpenMessageModal,
  onHireMe
}: HeroSectionProps) {
  const { update: updateSession } = useSession();
  const [isEditing, setIsEditing] = useState(false);
  const [isVisibilityModalOpen, setIsVisibilityModalOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [savingPersonal, setSavingPersonal] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form edit states
  const [editName, setEditName] = useState("");
  const [editTitle, setEditTitle] = useState("");
  const [editDob, setEditDob] = useState("");
  const [editGender, setEditGender] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [editLocation, setEditLocation] = useState("");

  const [editWorkStatus, setEditWorkStatus] = useState(true);
  const [editTimezone, setEditTimezone] = useState("");
  const [editAvatar, setEditAvatar] = useState("");

  // Skills & Languages edit states
  const [editSkills, setEditSkills] = useState<string[]>([]);
  const [newSkillInput, setNewSkillInput] = useState("");
  const [editLanguages, setEditLanguages] = useState<{ name: string; level: string }[]>([]);
  const [newLangName, setNewLangName] = useState("");
  const [newLangLevel, setNewLangLevel] = useState("Fluent");

  const labelClass = "text-xs font-bold text-slate-600 dark:text-zinc-400 uppercase tracking-wider";
  const inputClass = "w-full h-11 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-900 placeholder:text-slate-400 outline-none transition-all focus:border-blue-500 focus:ring-4 focus:ring-blue-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:placeholder:text-zinc-500 dark:focus:ring-blue-950/40";
  const primaryButtonClass = "inline-flex h-10 items-center justify-center gap-1.5 rounded-md bg-blue-600 px-5 text-xs sm:text-sm font-bold text-white shadow-sm transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer";
  const secondaryButtonClass = "inline-flex h-10 items-center justify-center rounded-md border border-slate-200 px-4 text-xs sm:text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900 cursor-pointer";

  useEffect(() => {
    if (personal) {
      setEditName(personal.name || "");
      setEditTitle(personal.title || "");
      setEditDob(personal.dob || "");
      setEditGender(personal.gender || "");
      setEditEmail(personal.email || "");
      setEditPhone(personal.phone || "");
      setEditLocation(personal.location || "");
      setEditWorkStatus(personal.workStatus !== undefined ? personal.workStatus : true);
      setEditTimezone(personal.timezone || "(GMT+05:30) Kolkata");
      setEditAvatar(personal.avatar || "/default-avatar.png");
    }

    if (skills) {
      setEditSkills(skills.map((s: any) => typeof s === 'string' ? s : (s?.name || String(s))));
    }

    if (languages) {
      setEditLanguages(languages.map((l: any) => typeof l === 'object' ? l : {
        name: l.split(" (")[0],
        level: l.includes("(") ? l.split(" (")[1].replace(")", "") : "Fluent"
      }));
    }
  }, [personal, skills, languages]);

  useEffect(() => {
    if (isVisibilityModalOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isVisibilityModalOpen]);

  const handleStartEditPersonal = () => {
    setEditName(personal.name || "");
    setEditTitle(personal.title || "");
    setEditDob(personal.dob || "");
    setEditGender(personal.gender || "");
    setEditEmail(personal.email || "");
    setEditPhone(personal.phone || "");
    setEditLocation(personal.location || "");
    setEditWorkStatus(personal.workStatus !== undefined ? personal.workStatus : true);
    setEditTimezone(personal.timezone || "(GMT+05:30) Kolkata");
    setEditAvatar(personal.avatar || "/default-avatar.png");
    setEditSkills(skills.map((s: any) => typeof s === 'string' ? s : (s?.name || String(s))));
    setEditLanguages(languages.map((l: any) => typeof l === 'object' ? l : {
      name: l.split(" (")[0],
      level: l.includes("(") ? l.split(" (")[1].replace(")", "") : "Fluent"
    }));
    setIsEditing(true);
  };

  const handleAddSkill = () => {
    if (!newSkillInput.trim()) return;
    if (editSkills.includes(newSkillInput.trim())) {
      toast.error("Skill already added");
      return;
    }
    setEditSkills([...editSkills, newSkillInput.trim()]);
    setNewSkillInput("");
  };

  const handleRemoveSkill = (skillToRemove: string) => {
    setEditSkills(editSkills.filter(s => s !== skillToRemove));
  };

  const handleAddLanguage = () => {
    if (!newLangName.trim()) return;
    if (editLanguages.some(l => l.name.toLowerCase() === newLangName.trim().toLowerCase())) {
      toast.error("Language already added");
      return;
    }
    setEditLanguages([...editLanguages, { name: newLangName.trim(), level: newLangLevel }]);
    setNewLangName("");
  };

  const handleRemoveLanguage = (langName: string) => {
    setEditLanguages(editLanguages.filter(l => l.name !== langName));
  };

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (readOnly) return;
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setUploadingAvatar(true);
      const url = await uploadFile(file);
      setEditAvatar(url.secure_url);

      // Save immediately to backend so the change reflects outside of edit mode
      await freelanceApi.updateUserProfile({ avatar: url.secure_url });
      await freelanceApi.updateMyProfile({ avatar: url.secure_url });
      if (updateSession) {
        await updateSession({ user: { image: url.secure_url, avatar: url.secure_url } });
      }
      if (onRefresh) await onRefresh();

      toast.success("Avatar uploaded successfully!");
    } catch {
      toast.error("Failed to upload avatar");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleDeleteAvatar = async () => {
    if (readOnly) return;
    try {
      setUploadingAvatar(true);
      const defaultAvatar = "/default-avatar.png";
      setEditAvatar(defaultAvatar);

      await freelanceApi.updateUserProfile({ avatar: defaultAvatar });
      await freelanceApi.updateMyProfile({ avatar: defaultAvatar });
      if (updateSession) {
        await updateSession({ user: { image: defaultAvatar, avatar: defaultAvatar } });
      }
      if (onRefresh) await onRefresh();

      toast.success("Profile photo removed successfully!");
    } catch {
      toast.error("Failed to remove profile photo");
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleSavePersonal = async () => {
    try {
      setSavingPersonal(true);

      const nameParts = editName.trim().split(" ");
      const firstName = nameParts[0] || "";
      const lastName = nameParts.slice(1).join(" ") || "";
      const langPayload = editLanguages.map(l => `${l.name} (${l.level})`);

      await freelanceApi.updateUserProfile({
        firstName,
        lastName,
        professionalHeadline: editTitle,
        dob: editDob,
        gender: editGender,
        email: editEmail,
        phone: editPhone,
        location: editLocation,
        skills: editSkills,
        languages: langPayload,
      });

      await freelanceApi.updateMyProfile({
        professionalTitle: editTitle,
        isAvailable: editWorkStatus,
        timezone: editTimezone,
        avatar: editAvatar,
        skills: editSkills,
        languages: langPayload,
      });

      if (updateSession) {
        await updateSession({
          user: {
            name: editName.trim(),
            firstName,
            lastName,
            image: editAvatar,
            avatar: editAvatar,
          },
        });
      }

      toast.success("Personal information updated successfully!");
      if (onRefresh) await onRefresh();
      setIsEditing(false);
    } catch {
      toast.error("Failed to update personal information");
    } finally {
      setSavingPersonal(false);
    }
  };

  const displayName = personal.name;
  const avatarUrl = personal.avatar || "/default-avatar.png";
  const headline = personal.title;
  const locationText = personal.location || (personal as any).city || (personal as any).country || "";

  return (
    <div className="bg-white dark:bg-zinc-950 border border-slate-200/80 dark:border-zinc-800 rounded-xl shadow-2xs p-4 sm:p-5 lg:py-4.5 lg:px-6 w-full relative">
      {!readOnly && isEditing ? (
        <div className="flex flex-col gap-6 rounded-md border border-dashed border-blue-200 bg-blue-50/30 p-4 sm:p-6 dark:border-blue-900/60 dark:bg-blue-950/10">
          <h3 className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">
            Edit Personal Information
          </h3>

          <div className="flex flex-col gap-6 w-full">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="flex flex-col gap-2">
                <label className={labelClass}>Full Name</label>
                <input
                  className={inputClass}
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="Full Name"
                />
              </div>

              <div className="flex flex-col gap-2">
                <label className={labelClass}>Professional Headline</label>
                <input
                  className={inputClass}
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  placeholder="e.g. Senior Full Stack Engineer"
                />
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <label className={labelClass}>Location</label>
              <input
                className={inputClass}
                value={editLocation}
                onChange={(e) => setEditLocation(e.target.value)}
                placeholder="City, Country"
              />
            </div>

            {/* Skills Editor */}
            <div className="flex flex-col gap-3.5">
              <label className={labelClass}>Skills</label>

              <div className="flex flex-wrap gap-2 items-center min-h-[46px]">
                {editSkills.map((skill) => (
                  <span
                    key={skill}
                    className="bg-blue-50 text-[#0066FF] text-xs font-semibold px-3 py-1.5 rounded-lg border border-blue-100 flex items-center gap-1.5 shadow-2xs"
                  >
                    <span>{skill}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSkill(skill)}
                      className="text-blue-400 hover:text-red-500 transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
              </div>

              <div className="flex items-center gap-3 w-full">
                <input
                  type="text"
                  className={inputClass}
                  placeholder="Add a skill (e.g. Next.js)..."
                  value={newSkillInput}
                  onChange={(e) => setNewSkillInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddSkill();
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={handleAddSkill}
                  className={secondaryButtonClass}
                >
                  Add
                </button>
              </div>
            </div>

            {/* Languages Editor */}
            <div className="flex flex-col gap-3.5">
              <label className={labelClass}>Languages</label>

              <div className="flex flex-wrap gap-2 items-center min-h-[46px]">
                {editLanguages.map((lang) => (
                  <span
                    key={lang.name}
                    className="bg-blue-50 text-[#0066FF] text-xs font-semibold px-3 py-1.5 rounded-lg border border-blue-100 flex items-center gap-1.5 shadow-2xs"
                  >
                    <span>{lang.name}</span>
                    <span className="text-[10px] opacity-75">({lang.level})</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveLanguage(lang.name)}
                      className="text-blue-400 hover:text-red-500 transition-colors cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
              </div>

              <div className="flex items-center gap-3 w-full">
                <input
                  type="text"
                  className={inputClass}
                  placeholder="Language..."
                  value={newLangName}
                  onChange={(e) => setNewLangName(e.target.value)}
                />
                <div className="relative shrink-0 w-32 sm:w-36">
                  <select
                    className={`${inputClass} appearance-none cursor-pointer pr-8`}
                    value={newLangLevel}
                    onChange={(e) => setNewLangLevel(e.target.value)}
                  >
                    <option value="Fluent">Fluent</option>
                    <option value="Native">Native</option>
                    <option value="Conversational">Conversational</option>
                    <option value="Basic">Basic</option>
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                </div>
                <button
                  type="button"
                  onClick={handleAddLanguage}
                  className={secondaryButtonClass}
                >
                  Add
                </button>
              </div>
            </div>

            {/* Actions Buttons */}
            <div className="flex flex-col-reverse sm:flex-row justify-end items-stretch sm:items-center gap-3 pt-2">
              <button
                onClick={() => setIsEditing(false)}
                className={secondaryButtonClass}
              >
                Cancel
              </button>
              <button
                onClick={handleSavePersonal}
                disabled={savingPersonal}
                className={primaryButtonClass}
              >
                {savingPersonal && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <Save className={savingPersonal ? "hidden" : "w-3.5 h-3.5"} />
                Save Changes
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 lg:gap-8 w-full font-plus-jakarta">
          {/* Left Side: Avatar + Details */}
          <div className="flex flex-col sm:flex-row items-center sm:items-center gap-5 sm:gap-6 flex-1 min-w-0">
            {/* Avatar Area */}
            <div className="relative shrink-0 group">
              <div
                className={`w-[110px] h-[110px] sm:w-[116px] sm:h-[116px] rounded-full overflow-hidden bg-slate-50 border-2 border-slate-100 shadow-sm flex items-center justify-center relative`}
              >
                {avatarUrl && !avatarUrl.includes("default-avatar") ? (
                  <img src={avatarUrl} alt={displayName} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full bg-blue-100 text-blue-600 flex items-center justify-center text-4xl sm:text-5xl font-bold uppercase">
                    {displayName ? displayName.charAt(0) : "U"}
                  </div>
                )}
                {!readOnly && (
                  <div className="absolute inset-0 bg-black/40 flex items-center justify-center gap-3 opacity-0 group-hover:opacity-100 transition-opacity rounded-full">
                    {uploadingAvatar ? (
                      <Loader2 className="w-6 h-6 text-white animate-spin" />
                    ) : (
                      <>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            fileInputRef.current?.click();
                          }}
                          className="w-8 h-8 rounded-full bg-white/20 hover:bg-white/40 flex items-center justify-center transition-colors backdrop-blur-sm"
                          title="Change photo"
                        >
                          <Camera className="w-4 h-4 text-white" />
                        </button>
                        {avatarUrl && !avatarUrl.includes("default-avatar") && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteAvatar();
                            }}
                            className="w-8 h-8 rounded-full bg-rose-500/80 hover:bg-rose-600 flex items-center justify-center transition-colors backdrop-blur-sm"
                            title="Remove photo"
                          >
                            <X className="w-4 h-4 text-white" />
                          </button>
                        )}
                      </>
                    )}
                  </div>
                )}
              </div>
              {!readOnly && (
                <input
                  type="file"
                  ref={fileInputRef}
                  className="hidden"
                  accept="image/jpeg, image/png, image/webp"
                  onChange={handleAvatarUpload}
                />
              )}
              {((personal as any)?.privacySettings?.showOnline !== false) && (
                <div className="absolute bottom-1 right-3 w-4 h-4 bg-[#22C55E] rounded-full border-2 border-white shadow-xs z-10 pointer-events-none"></div>
              )}
            </div>

            {/* Details Column */}
            <div className="flex flex-col gap-1.5 w-full text-center sm:text-left min-w-0">
              <div className="flex flex-wrap justify-center sm:justify-start items-center gap-2.5">
                <h2 className="font-bold text-2xl text-[#191C1D] tracking-tight break-words max-w-full leading-snug">
                  {displayName}
                </h2>
                <BadgeCheck className="w-5 h-5 text-[#0066FF] fill-[#0066FF] text-white shrink-0" strokeWidth={2.2} />
                <div className="bg-[rgba(220,155,34,0.1)] text-[#DC9B22] text-[10px] font-bold px-2.5 py-0.5 rounded-md flex items-center gap-1 uppercase tracking-wider shrink-0">
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M20.2 3.6H17V2.5C17 2.22 16.78 2 16.5 2H7.5C7.22 2 7 2.22 7 2.5V3.6H3.8C2.81 3.6 2 4.41 2 5.4V8.5C2 10.98 4.02 13 6.5 13H7.54C8.25 14.81 9.94 16.14 12 16.35V20H9.5C9.22 20 9 20.22 9 20.5V21.5C9 21.78 9.22 22 9.5 22H14.5C14.78 22 15 21.78 15 21.5V20.5C15 20.22 14.78 20 14.5 20H12V16.35C14.06 16.14 15.75 14.81 16.46 13H17.5C19.98 13 22 10.98 22 8.5V5.4C22 4.41 21.19 3.6 20.2 3.6ZM6.5 11.5C4.85 11.5 3.5 10.15 3.5 8.5V5.1H7V11.13C6.83 11.27 6.67 11.4 6.5 11.5ZM20.5 8.5C20.5 10.15 19.15 11.5 17.5 11.5C17.33 11.4 17.17 11.27 17 11.13V5.1H20.2C20.37 5.1 20.5 5.23 20.5 5.4V8.5Z" fill="#DC9B22" />
                  </svg>
                  <span>TOP RATED PLUS</span>
                </div>
              </div>

              {/* Headline & Location/Time Inline Row */}
              <div className="flex flex-wrap justify-center sm:justify-start items-center gap-3 text-xs text-slate-500 font-medium mt-0.5">
                {headline && (
                  <span className="text-[14px] font-semibold text-slate-700 dark:text-zinc-300">{headline}</span>
                )}
                {headline && (showLocation || showLocalTime) && (
                  <span className="hidden sm:inline text-slate-200 dark:text-zinc-700">|</span>
                )}
                {showLocation && locationText && (
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{locationText}</span>
                  </div>
                )}
                {showLocation && showLocalTime && <span className="hidden sm:inline text-slate-200 dark:text-zinc-700">|</span>}
                {showLocalTime && (
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>10:30 AM local time</span>
                  </div>
                )}
                <div className="flex items-center gap-1.5 text-[#16A34A] font-semibold">
                  <span className="w-2 h-2 rounded-full bg-[#16A34A] animate-pulse"></span>
                  <span>Active today</span>
                </div>
              </div>

              {/* Skills & Languages Pills */}
              <div className="flex flex-wrap justify-center sm:justify-start items-center gap-1.5 mt-2">
                {showSkillsState && skills && skills.length > 0 && skills.map((skill: any, idx: number) => {
                  const skillName = typeof skill === 'string' ? skill : (skill?.name || String(skill));
                  return (
                    <span key={`hero-skill-${skillName}-${idx}`} className="bg-slate-100 text-slate-700 px-2.5 py-1 rounded-md text-[10.5px] font-bold border border-slate-200/50">
                      {skillName}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Side: Starting Price + Actions */}
          <div className="flex flex-col items-center lg:items-end justify-end gap-2.5 w-full lg:w-auto shrink-0 mt-2 lg:mt-0">

            {/* Action Buttons Row */}
            <div className="flex items-center gap-2 relative">
              {readOnly ? (
                isOwnProfile ? (
                  <button
                    onClick={() => {
                      if (typeof window !== "undefined") window.location.href = "/seller/profile";
                    }}
                    className="h-9 px-4 bg-[#0066FF] hover:bg-blue-600 active:scale-98 text-white font-bold rounded-md text-xs leading-none flex items-center justify-center gap-1.5 transition-all shadow-xs cursor-pointer"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Edit My Profile
                  </button>
                ) : (
                  <>
                    {onHireMe && (
                      <button
                        onClick={onHireMe}
                        className="h-9 px-4 bg-[#0066FF] hover:bg-blue-600 active:scale-98 text-white font-bold rounded-md text-xs leading-none flex items-center justify-center gap-1.5 transition-all shadow-xs cursor-pointer"
                      >
                        Hire Me
                      </button>
                    )}
                    {onOpenMessageModal && (
                      <button
                        onClick={onOpenMessageModal}
                        className="h-9 px-4 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 hover:bg-slate-50 dark:hover:bg-zinc-800 text-slate-800 dark:text-zinc-100 font-bold rounded-md text-xs leading-none flex items-center justify-center gap-1.5 transition-all shadow-2xs cursor-pointer"
                      >
                        Message
                      </button>
                    )}
                  </>
                )
              ) : (
                <button
                  onClick={handleStartEditPersonal}
                  className="h-9 px-3.5 bg-[#0066FF] hover:bg-blue-600 active:scale-98 text-white font-bold rounded-md text-xs leading-none flex items-center justify-center gap-1.5 transition-all shadow-xs cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" /> Edit Profile
                </button>
              )}

              <button
                onClick={() => setIsShareModalOpen(true)}
                className="w-9 h-9 rounded-full border border-slate-200/80 dark:border-zinc-800 bg-[#F8FAFC] dark:bg-zinc-900 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-500 hover:text-slate-700 transition-all flex items-center justify-center active:scale-95 shadow-2xs cursor-pointer"
                title="Share Profile"
              >
                <Share2 className="w-4 h-4" strokeWidth={1.85} />
              </button>

              {!readOnly && (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setIsVisibilityModalOpen(!isVisibilityModalOpen)}
                    className="w-9 h-9 rounded-full border border-slate-200/80 dark:border-zinc-800 bg-[#F8FAFC] dark:bg-zinc-900 hover:bg-slate-100 dark:hover:bg-zinc-800 text-slate-500 hover:text-slate-700 transition-all flex items-center justify-center active:scale-95 shadow-2xs cursor-pointer"
                    title="Profile Visibility Settings"
                  >
                    <MoreVertical className="w-4 h-4" strokeWidth={1.85} />
                  </button>

                  {/* Small Floating Card Popover directly below 3-dots button */}
                  {isVisibilityModalOpen && (
                    <div className="absolute right-0 top-full mt-2.5 z-50 w-72 sm:w-[350px] bg-white dark:bg-zinc-950 border border-slate-200 dark:border-zinc-800 rounded-2xl p-4 shadow-xl animate-in fade-in slide-in-from-top-2 font-plus-jakarta">
                      <div className="flex items-center justify-between border-b border-slate-100 dark:border-zinc-800 pb-2 mb-3">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-blue-600 dark:text-blue-400">
                          Profile Visibility
                        </span>
                        <button
                          type="button"
                          onClick={() => setIsVisibilityModalOpen(false)}
                          className="w-6 h-6 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-500 flex items-center justify-center hover:bg-slate-200 dark:hover:bg-zinc-700 transition-colors border-0 cursor-pointer"
                          title="Close"
                        >
                          <X size={13} />
                        </button>
                      </div>

                      <ProfileVisibilitySection
                        showLocation={showLocation}
                        showLocalTime={showLocalTime}
                        showSkillsState={showSkillsState}
                        showWorkHistoryState={showWorkHistoryState}
                        onToggleLocation={onToggleLocation || (() => { })}
                        onToggleLocalTime={onToggleLocalTime || (() => { })}
                        onToggleSkills={onToggleSkills || (() => { })}
                        onToggleWorkHistory={onToggleWorkHistory || (() => { })}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Share Profile Modal */}
      <ShareModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        item={{
          _id: personal.email || "seller-profile",
          title: `${personal.name} - ${personal.title || "Freelancer Profile"}`,
          description: `Check out ${personal.name}'s profile on EduProva Freelance Marketplace.`
        }}
        type="profile"
        customUrl={typeof window !== 'undefined' ? window.location.href : ''}
      />
    </div>
  );
}
