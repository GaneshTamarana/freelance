"use client"

import {
  CircleCheckIcon,
  InfoIcon,
  Loader2Icon,
  OctagonXIcon,
  TriangleAlertIcon,
} from "lucide-react"
import { useTheme } from "next-themes"
import { Toaster as Sonner, type ToasterProps } from "sonner"

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()

  return (
    <Sonner
      theme="light"
      className="toaster group"
      toastOptions={{
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-white group-[.toaster]:text-slate-950 group-[.toaster]:border-slate-200/60 group-[.toaster]:shadow-[0_20px_50px_-15px_rgba(0,0,0,0.1)] group-[.toaster]:rounded-3xl group-[.toaster]:font-sans !px-5 !py-4 group-[.toaster]:border group-[.toaster]:backdrop-blur-none data-[expanded=true]:!h-auto",
          description: "group-[.toast]:text-slate-600 group-[.toast]:font-medium group-[.toast]:text-[13px] group-[.toast]:mt-1.5",
          actionButton:
            "group-[.toast]:bg-[#1E62FF] group-[.toast]:text-white group-[.toast]:font-bold group-[.toast]:rounded-2xl group-[.toast]:px-5 group-[.toast]:h-10 group-[.toast]:text-[13px] transition-all hover:scale-[1.02] active:scale-[0.98] shadow-lg shadow-blue-500/10",
          cancelButton:
            "group-[.toast]:bg-slate-50 group-[.toast]:text-slate-900 group-[.toast]:font-bold group-[.toast]:rounded-2xl group-[.toast]:px-5 group-[.toast]:h-10 group-[.toast]:text-[13px] transition-all hover:bg-slate-100",
          success: "group-[.toaster]:border-emerald-500/30",
          error: "group-[.toaster]:border-rose-500/30",
          warning: "group-[.toaster]:border-amber-500/30",
          info: "group-[.toaster]:border-blue-500/30",
        },
      }}
      icons={{
        success: <CircleCheckIcon className="size-5 text-emerald-500" strokeWidth={2.5} />,
        info: <InfoIcon className="size-5 text-blue-500" strokeWidth={2.5} />,
        warning: <TriangleAlertIcon className="size-5 text-amber-500" strokeWidth={2.5} />,
        error: <OctagonXIcon className="size-5 text-rose-500" strokeWidth={2.5} />,
        loading: <div className="size-5 border-2 border-slate-100 border-t-blue-500 rounded-full animate-spin" />,
      }}
      {...props}
    />
  )
}

export { Toaster }
