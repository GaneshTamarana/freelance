"use client";

import React, { useState, useEffect } from "react";
import { Pencil, X, UploadCloud, Play, Loader2, Save } from "lucide-react";
import { freelanceApi } from "@/lib/freelance-api";
import { uploadFile } from "@/lib/upload-utils";
import { toast } from "sonner";

interface IntroVideoSectionProps {
  introVideo: string;
  introVideoLink: string;
  introVideoCaption: string;
  onRefresh?: () => Promise<void>;
  readOnly?: boolean;
  onEditChange?: (isEditing: boolean) => void;
}

const getYouTubeId = (url: string) => {
  if (!url) return null;
  const cleanUrl = url.trim();
  if (cleanUrl.includes("youtube.com/shorts/")) {
    const parts = cleanUrl.split("youtube.com/shorts/");
    return parts[1]?.split("?")[0]?.split("&")[0] || null;
  }
  if (cleanUrl.includes("youtube.com/watch")) {
    return cleanUrl.split("v=")[1]?.split("&")[0] || null;
  }
  if (cleanUrl.includes("youtu.be/")) {
    return cleanUrl.split("youtu.be/")[1]?.split("?")[0]?.split("&")[0] || null;
  }
  if (cleanUrl.includes("youtube.com/embed/")) {
    return cleanUrl.split("youtube.com/embed/")[1]?.split("?")[0]?.split("&")[0] || null;
  }
  return null;
};

const getVimeoId = (url: string) => {
  if (!url) return null;
  const cleanUrl = url.trim();
  if (cleanUrl.includes("player.vimeo.com/video/")) {
    return cleanUrl.split("player.vimeo.com/video/")[1]?.split("?")[0]?.split("&")[0] || null;
  }
  if (cleanUrl.includes("vimeo.com/")) {
    const parts = cleanUrl.split("/");
    const id = parts[parts.length - 1]?.split("?")[0]?.split("&")[0];
    if (id && /^\d+$/.test(id)) return id;
  }
  return null;
};

export default function IntroVideoSection({ introVideo, introVideoLink, introVideoCaption, onRefresh, readOnly = false, onEditChange }: IntroVideoSectionProps) {
  const [isEditingVideo, setIsEditingVideo] = useState(false);
  const [tempVideoUrl, setTempVideoUrl] = useState("");
  const [tempVideoLink, setTempVideoLink] = useState("");
  const [tempCaption, setTempCaption] = useState("");
  const [isPlaying, setIsPlaying] = useState(false);
  const [vimeoThumbnail, setVimeoThumbnail] = useState("");
  const [uploadingVideo, setUploadingVideo] = useState(false);
  const [savingVideo, setSavingVideo] = useState(false);

  const labelClass = "text-xs font-bold text-slate-600 dark:text-zinc-400 uppercase tracking-wider";
  const inputClass = "w-full h-11 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-900 placeholder:text-slate-400 outline-none transition-all focus:border-blue-500 focus:ring-4 focus:ring-blue-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-50 dark:placeholder:text-zinc-500 dark:focus:ring-blue-950/40";
  const actionButtonClass = "inline-flex h-9 items-center justify-center gap-1.5 rounded-md border border-slate-200 px-3 text-xs font-bold text-slate-900 transition-colors hover:bg-slate-50 dark:border-zinc-800 dark:text-zinc-100 dark:hover:bg-zinc-900 cursor-pointer";
  const primaryButtonClass = "inline-flex h-10 items-center justify-center gap-1.5 rounded-md bg-blue-600 px-5 text-xs sm:text-sm font-bold text-white shadow-sm transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer";
  const secondaryButtonClass = "inline-flex h-10 items-center justify-center rounded-md border border-slate-200 px-4 text-xs sm:text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50 dark:border-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-900 cursor-pointer";

  useEffect(() => {
    const vimeoId = getVimeoId(introVideoLink);
    if (vimeoId) {
      fetch(`https://vimeo.com/api/v2/video/${vimeoId}.json`)
        .then(res => res.json())
        .then(vdata => {
          if (vdata && vdata[0] && vdata[0].thumbnail_large) {
            setVimeoThumbnail(vdata[0].thumbnail_large);
          }
        })
        .catch(() => setVimeoThumbnail(""));
    } else {
      setVimeoThumbnail("");
    }
  }, [introVideoLink]);

  const handleStartEdit = () => {
    setTempVideoUrl(introVideo || "");
    setTempVideoLink(introVideoLink || "");
    setTempCaption(introVideoCaption || "");
    setIsEditingVideo(true);
    onEditChange?.(true);
  };

  const handleSaveVideo = async () => {
    try {
      setSavingVideo(true);
      await freelanceApi.updateMyProfile({
        introVideo: tempVideoUrl,
        introVideoLink: tempVideoLink,
        introVideoCaption: tempCaption,
      });
      setIsEditingVideo(false);
      onEditChange?.(false);
      onRefresh?.();
      toast.success("Intro video updated!");
    } catch {
      toast.error("Failed to update intro video");
    } finally {
      setSavingVideo(false);
    }
  };

  const getEmbedUrl = (url: string) => {
    if (!url) return null;
    const cleanUrl = url.trim();

    if (cleanUrl.includes("youtube.com/embed/") || cleanUrl.includes("player.vimeo.com/video/")) {
      if (!cleanUrl.includes("autoplay=")) {
        return cleanUrl.includes("?") ? `${cleanUrl}&autoplay=1` : `${cleanUrl}?autoplay=1`;
      }
      return cleanUrl;
    }

    // YouTube Shorts
    if (cleanUrl.includes("youtube.com/shorts/")) {
      const parts = cleanUrl.split("youtube.com/shorts/");
      const videoId = parts[1]?.split("?")[0]?.split("&")[0];
      return videoId ? `https://www.youtube.com/embed/${videoId}?autoplay=1` : null;
    }

    // YouTube watch URL
    if (cleanUrl.includes("youtube.com/watch")) {
      const videoId = cleanUrl.split("v=")[1]?.split("&")[0];
      return videoId ? `https://www.youtube.com/embed/${videoId}?autoplay=1` : null;
    }

    // YouTube share URL (youtu.be)
    if (cleanUrl.includes("youtu.be/")) {
      const videoId = cleanUrl.split("youtu.be/")[1]?.split("?")[0]?.split("&")[0];
      return videoId ? `https://www.youtube.com/embed/${videoId}?autoplay=1` : null;
    }

    // Vimeo URL
    if (cleanUrl.includes("vimeo.com/")) {
      const parts = cleanUrl.split("/");
      const videoId = parts[parts.length - 1]?.split("?")[0]?.split("&")[0];
      if (videoId && /^\d+$/.test(videoId)) {
        return `https://player.vimeo.com/video/${videoId}?autoplay=1`;
      }
    }

    return null;
  };

  const hasVideo = !!(introVideo || introVideoLink);
  const embedUrl = getEmbedUrl(introVideoLink);

  return (
    <div className="flex flex-col gap-5 w-full">
      <div className="flex justify-between items-center mb-0">
        <h3 className="text-lg sm:text-xl font-bold text-slate-900 dark:text-zinc-100 tracking-tight">Intro Video</h3>
        {!readOnly && !isEditingVideo && (
          <button 
            onClick={handleStartEdit}
            className={actionButtonClass}
          >
            <Pencil className="w-3.5 h-3.5" /> Edit
          </button>
        )}
      </div>

      {isEditingVideo ? (
        <div className="flex flex-col gap-6 rounded-md border border-dashed border-blue-200 bg-blue-50/30 p-4 sm:p-6 dark:border-blue-900/60 dark:bg-blue-950/10">
          <div className="flex justify-between items-center">
            <h4 className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">Edit Intro Video</h4>
            <button onClick={() => { setIsEditingVideo(false); onEditChange?.(false); }} className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:text-zinc-500 dark:hover:bg-rose-950/30 dark:hover:text-rose-400">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="flex flex-col gap-2">
            <label className={labelClass}>Video Upload (MP4/MOV)</label>
            <div className="flex flex-col items-center justify-center border border-dashed border-blue-200 bg-white rounded-md p-4 text-center relative cursor-pointer hover:bg-slate-50 transition-colors dark:border-blue-900/60 dark:bg-zinc-900">
              <input 
                type="file"
                accept="video/mp4, video/quicktime"
                className="absolute inset-0 opacity-0 cursor-pointer w-full h-full z-20"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  if (!['video/mp4', 'video/quicktime'].includes(file.type)) {
                    toast.error("Invalid format. Use MP4 or MOV");
                    return;
                  }
                  try {
                    setUploadingVideo(true);
                    const url = await uploadFile(file);
                    setTempVideoUrl(url.secure_url);
                    toast.success("Video uploaded successfully!");
                  } catch {
                    toast.error("Failed to upload video");
                  } finally {
                    setUploadingVideo(false);
                  }
                }}
              />
              <div className="flex flex-col items-center gap-1.5 z-10">
                <UploadCloud className="w-8 h-8 text-slate-400" />
                <span className="text-xs font-bold text-slate-600">Click to upload file</span>
                <span className="text-[10px] text-slate-400 font-semibold">Max 2 minutes • MP4/MOV</span>
              </div>
              {tempVideoUrl && (
                <span className="text-[10px] text-emerald-650 font-bold mt-2 truncate w-full max-w-[200px] z-10">
                  Uploaded: {tempVideoUrl.substring(tempVideoUrl.lastIndexOf('/') + 1)}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label className={labelClass}>Link from YouTube/Vimeo (Alternative)</label>
            <input 
              className={inputClass}
              value={tempVideoLink}
              onChange={(e) => setTempVideoLink(e.target.value)}
              placeholder="e.g. https://youtube.com/watch?v=..."
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className={labelClass}>Video Caption</label>
            <input 
              className={inputClass}
              value={tempCaption}
              onChange={(e) => setTempCaption(e.target.value)}
              placeholder="Watch my workflow and project walkthrough demo."
            />
          </div>

          <div className="flex flex-col-reverse sm:flex-row justify-end items-stretch sm:items-center gap-3 pt-2">
            <button 
              type="button"
              onClick={() => { setIsEditingVideo(false); onEditChange?.(false); }}
              className={secondaryButtonClass}
            >
              Cancel
            </button>
            <button 
              type="button"
              onClick={handleSaveVideo}
              disabled={savingVideo || uploadingVideo}
              className={primaryButtonClass}
            >
              {savingVideo ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              Save
            </button>
          </div>
        </div>
      ) : (
        <>
          <div className="relative rounded-md overflow-hidden aspect-video bg-slate-900 border border-slate-150 shadow-sm">
            {isPlaying && hasVideo && (
              <button 
                onClick={(e) => {
                  e.stopPropagation();
                  setIsPlaying(false);
                }}
                className="absolute top-2.5 right-2.5 z-30 w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black/80 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            
            {isPlaying && hasVideo ? (
              introVideo ? (
                <video
                  src={introVideo}
                  controls
                  autoPlay
                  className="w-full h-full object-cover rounded-md"
                />
              ) : embedUrl ? (
                <iframe
                  src={embedUrl}
                  allow="autoplay; encrypted-media; picture-in-picture"
                  allowFullScreen
                  className="w-full h-full border-0 rounded-md"
                />
              ) : (
                <video
                  src={introVideoLink}
                  controls
                  autoPlay
                  className="w-full h-full object-cover rounded-md"
                />
              )
            ) : (
              <div 
                className="w-full h-full relative cursor-pointer"
                onClick={() => {
                  if (hasVideo) {
                    setIsPlaying(true);
                  } else if (!readOnly) {
                    toast.info("No video uploaded or linked yet. Click 'Edit' to add one.");
                    handleStartEdit();
                  }
                }}
              >
                {introVideo ? (
                  <video
                    src={introVideo}
                    preload="metadata"
                    className="w-full h-full object-cover opacity-80"
                  />
                ) : getYouTubeId(introVideoLink) ? (
                  <img
                    src={`https://img.youtube.com/vi/${getYouTubeId(introVideoLink)}/hqdefault.jpg`}
                    alt="Video Intro Thumbnail"
                    className="w-full h-full object-cover opacity-80"
                  />
                ) : getVimeoId(introVideoLink) ? (
                  <img
                    src={vimeoThumbnail || "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=400&auto=format&fit=crop"}
                    alt="Video Intro Thumbnail"
                    className="w-full h-full object-cover opacity-80"
                  />
                ) : (
                  <img
                    src="https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=400&auto=format&fit=crop"
                    alt="Intro Placeholder"
                    className="w-full h-full object-cover opacity-80"
                  />
                )}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-12 h-12 rounded-full bg-[#0066FF] text-white flex items-center justify-center shadow-md hover:bg-blue-600 transition-transform active:scale-95">
                    <Play className="w-4 h-4 fill-white ml-0.5" />
                  </div>
                </div>
              </div>
            )}
          </div>
          <p className="text-slate-600 font-semibold text-sm mt-3">
            {introVideoCaption || "Watch my workflow and project walkthrough demo."}
          </p>
        </>
      )}
    </div>
  );
}
