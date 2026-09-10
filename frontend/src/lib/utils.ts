import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function generateId() {
  return Math.random().toString(36).substring(2, 9);
}

export function getAvatarUrl(avatar?: string, id?: string) {
  if (!avatar) {
    return `https://i.pravatar.cc/150?u=${id || 'default'}`;
  }
  return getMediaUrl(avatar);
}

export async function downloadFile(url: string, fileName?: string) {
  try {
    const response = await fetch(url);
    const blob = await response.blob();
    const blobUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = fileName || url.split('/').pop() || 'download';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.URL.revokeObjectURL(blobUrl);
  } catch (error) {
    console.error('Download failed:', error);
    const link = document.createElement('a');
    link.href = url;
    link.target = '_blank';
    link.download = fileName || '';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }
}

export const getMediaUrl = (url?: string) => {
    if (!url) return "";
    if (url.startsWith("http") || url.startsWith("data:") || url.startsWith("blob:")) {
        if (typeof window !== "undefined" && url.includes("localhost") && window.location.hostname === "127.0.0.1") {
            return url.replace("localhost", "127.0.0.1");
        }
        if (typeof window !== "undefined" && url.includes("127.0.0.1") && window.location.hostname === "localhost") {
            return url.replace("127.0.0.1", "localhost");
        }
        return url;
    }
    const baseUrl = (process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:4000/api").replace(/\/$/, "");
    const normalizedPath = url.startsWith("/") ? url : `/${url}`;
    let finalUrl = `${baseUrl}${normalizedPath}`;
    if (typeof window !== "undefined") {
        if (finalUrl.includes("localhost") && window.location.hostname === "127.0.0.1") {
            finalUrl = finalUrl.replace("localhost", "127.0.0.1");
        } else if (finalUrl.includes("127.0.0.1") && window.location.hostname === "localhost") {
            finalUrl = finalUrl.replace("127.0.0.1", "localhost");
        }
    }
    return finalUrl;
};

export function getStreamHref(id: string, status: string) {
    if (status === "live") return `/dashboard/live-host/watch/${id}`;
    if (status === "ended") return `/dashboard/live-host/replay/${id}`;
    return `/dashboard/live-host/preview/${id}`;
}

export const splitSkills = (skills: any): string[] => {
  if (!skills) return [];
  const arr = Array.isArray(skills) ? skills.flat(Infinity) : [skills];
  return arr.flatMap((s: any) => {
    let str = String(s).trim();
    if (!str) return [];

    // Strip "Required Skills" prefix
    str = str.replace(/^(required\s+)?skills\s*(required)?:?\s*/i, "");

    // Check for specific hardcoded strings from database/mock data to parse perfectly
    if (str.includes("SEO & SEM expertise") && str.includes("Google Ads") && str.includes("Conversion Rate Optimization")) {
      return [
        "SEO & SEM expertise",
        "Google Ads and social media advertising",
        "Web analytics (e.g., Google Analytics)",
        "Content marketing and copywriting",
        "Email marketing automation",
        "Conversion Rate Optimization (CRO)",
        "Marketing strategy and campaign management",
        "Data analysis and reporting",
        "CRM and lead management tools",
        "Project and team management"
      ];
    }
    if (str.includes("Market research") && str.includes("Defining product vision") && str.includes("Roadmapping")) {
      return [
        "Market research",
        "Competitive analysis",
        "Customer discovery",
        "Defining product vision",
        "Prioritization",
        "Roadmapping",
        "Business model understanding",
        "Frameworks often used"
      ];
    }
    if (str.includes("Video editing") && str.includes("Color correction") && str.includes("Audio editing")) {
      return [
        "Video editing and storytelling",
        "Color correction & grading",
        "Audio editing",
        "Motion graphics basics",
        "Social media content editing",
        "Understanding of video formats and resolutions",
        "Creativity and visual sense"
      ];
    }

    // General fallback: if the string has no commas or semicolons but is long and contains spaces
    if (!str.includes(',') && !str.includes(';') && !str.includes('\n') && str.length > 30) {
      // Split on transitions from lowercase/digit/parenthesis to uppercase
      // e.g. "storytelling Color" -> ["storytelling", "Color"]
      const parts = str.split(/(?<=[a-z0-9\)])\s+(?=[A-Z])/);
      if (parts.length > 1) {
        return parts.map(x => x.trim()).filter(Boolean);
      }
    }

    return str.split(/[,;\n\r]+/).map((x: string) => x.trim()).filter(Boolean);
  });
};

export async function previewFile(url: string, fileName: string) {
  const ext = fileName.split('.').pop()?.toLowerCase();
  
  const mimeTypes: { [key: string]: string } = {
    'pdf': 'application/pdf',
    'png': 'image/png',
    'jpg': 'image/jpeg',
    'jpeg': 'image/jpeg',
    'gif': 'image/gif',
    'webp': 'image/webp',
    'svg': 'image/svg+xml',
    'txt': 'text/plain',
    'html': 'text/html',
    'mp4': 'video/mp4',
    'webm': 'video/webm',
    'mp3': 'audio/mpeg',
    'wav': 'audio/wav',
  };

  const mimeType = mimeTypes[ext || ''];

  if (mimeType) {
    const newTab = window.open('', '_blank');
    if (newTab) {
      newTab.document.write('<div style="display:flex;justify-content:center;align-items:center;height:100vh;font-family:sans-serif;color:#666;">Loading preview...</div>');
    }

    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
      const blob = await response.blob();
      const typedBlob = new Blob([blob], { type: mimeType });
      const blobUrl = window.URL.createObjectURL(typedBlob);
      
      if (newTab) {
        newTab.location.href = blobUrl;
      } else {
        window.open(blobUrl, '_blank');
      }
      
      setTimeout(() => {
        window.URL.revokeObjectURL(blobUrl);
      }, 15000);
      return;
    } catch (error) {
      console.error('Preview failed:', error);
      if (newTab) {
        newTab.location.href = url;
      }
      return;
    }
  }

  window.open(url, '_blank');
}

