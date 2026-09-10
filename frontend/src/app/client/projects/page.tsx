"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter } from "next/navigation";
import {
  Briefcase,
  Plus,
  Clock,
  Star,
  Users,
  ChevronDown,
  ArrowRight,
  ArrowLeft,
  Wallet,
  Loader2,
  Eye,
  MessageSquare,
  Filter,
  LayoutGrid,
  Table as TableIcon,
  Search,
  X,
  ShieldCheck,
  CheckCircle2,
  SlidersHorizontal,
  ArrowUpDown,
  Folder,
  MoreVertical,
  Pencil,
  Info,
  Check,
  Copy,
  Trash2,
  PauseCircle,
  Share2,
  ExternalLink,
  AlertTriangle
} from "lucide-react";
import { ClientProjectCardSkeleton } from "@/components/skeletons/variants/ProjectCardListSkeleton";
import { useSession } from "next-auth/react";
import { useOrders } from "@/hooks/freelance/useOrders";
import { useMyProjects, useDeleteProject, useCloseProject } from "@/hooks/freelance/useProjects";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/EmptyState";

const stripHtmlTags = (html?: string) => {
  if (!html) return "";
  return html.replace(/<[^>]*>/g, "").trim();
};

const getTimeAgo = (date: string) => {
  if (!date) return "recently";
  const now = new Date();
  const then = new Date(date);
  const diffInMs = now.getTime() - then.getTime();
  const diffInHours = Math.floor(diffInMs / (1000 * 60 * 60));
  if (diffInHours < 1) return "just now";
  if (diffInHours < 24) return `${diffInHours} hour${diffInHours > 1 ? 's' : ''} ago`;
  const diffInDays = Math.floor(diffInHours / 24);
  return `${diffInDays} day${diffInDays > 1 ? 's' : ''} ago`;
};

const formatDateShort = (dateString?: string) => {
  if (!dateString) return "Recently";
  const d = new Date(dateString);
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
};

const formatCategory = (cat?: string) => {
  if (!cat) return "Programming & Tech";
  const formatted = cat.toLowerCase().replace(/\b\w/g, l => l.toUpperCase());
  return formatted.replace(/Programming\s*&\s*Tech/i, "Programming & Tech");
};

const getFormattedDueDateParts = (project: any, allOrders: any[]) => {
  const duration = project.durationDays || 7;
  const matchingOrder = allOrders.find(o =>
    (o.projectId?._id === project._id) || (o.projectId === project._id)
  );

  const startDateStr = matchingOrder?.createdAt || project.createdAt;
  const startDate = startDateStr ? new Date(startDateStr) : new Date();
  const dueDate = new Date(startDate.getTime() + duration * 86400000);

  const now = new Date();
  const diffTime = dueDate.getTime() - now.getTime();
  const daysLeft = Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));

  const dateStr = dueDate.toLocaleDateString("en-US", { month: "short", day: "numeric" });

  return {
    dateStr: `Due ${dateStr}`,
    daysLeftStr: daysLeft === 0 ? "Today" : `${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left`,
  };
};

type ProjectState = "HIRING" | "HIRED" | "DRAFT" | "COMPLETED";

const getProjectState = (project: any, allOrders: any[], hiredMap: Record<string, boolean>): ProjectState => {
  if (project.status === 'draft' || project.isDraft) return 'DRAFT';
  const matchingOrder = allOrders.find(o =>
    (o.projectId?._id === project._id) || (o.projectId === project._id)
  );
  if (matchingOrder && matchingOrder.status === 'completed') return 'COMPLETED';
  if (matchingOrder || hiredMap[project._id] || project.status === 'in_progress' || project.status === 'assigned') {
    return 'HIRED';
  }
  return 'HIRING';
};

const getProjectStatusTag = (project: any, allOrders: any[]) => {
  const matchingOrder = allOrders.find(o =>
    (o.projectId?._id === project._id) || (o.projectId === project._id)
  );

  if (project.status === 'deleted') return { label: 'Removed', color: 'rose', orderId: null };
  if (matchingOrder) {
    if (matchingOrder.status === 'completed') return { label: 'Completed', color: 'emerald', orderId: matchingOrder._id };
    if (matchingOrder.status === 'delivered') return { label: 'Delivered', color: 'purple', orderId: matchingOrder._id };
    return { label: 'In Progress', color: 'indigo', orderId: matchingOrder._id };
  }
  if (project.status === 'closed') return { label: 'Closed', color: 'gray', orderId: null };
  return { label: 'Hiring', color: 'emerald', orderId: null };
};

const ProjectTableView = ({
  projects,
  orders,
  hiredProjects,
  activeMenuId,
  setActiveMenuId,
  copiedId,
  setCopiedId,
  setDeleteTarget,
  closeProjectMutation
}: {
  projects: any[];
  orders: any[];
  hiredProjects: any;
  activeMenuId: string | null;
  setActiveMenuId: (id: string | null) => void;
  copiedId: string | null;
  setCopiedId: (id: string | null) => void;
  setDeleteTarget: (p: any) => void;
  closeProjectMutation: any;
}) => {
  const router = useRouter();

  // Interactive Resizable Column Widths (in pixels)
  const [colWidths, setColWidths] = useState<Record<string, number>>({
    project: 340,
    category: 180,
    status: 160,
    budget: 120,
    proposals: 150,
  });

  const [resizingCol, setResizingCol] = useState<string | null>(null);

  const handleMouseDown = (colKey: string, startX: number) => {
    setResizingCol(colKey);
    const startWidth = colWidths[colKey] || 150;

    const onMouseMove = (e: MouseEvent) => {
      const deltaX = e.clientX - startX;
      const minWidths: Record<string, number> = {
        project: 180,
        category: 120,
        status: 120,
        budget: 90,
        proposals: 110,
      };
      const minW = minWidths[colKey] || 90;
      setColWidths((prev) => ({
        ...prev,
        [colKey]: Math.max(minW, startWidth + deltaX),
      }));
    };

    const onMouseUp = () => {
      setResizingCol(null);
      document.removeEventListener("mousemove", onMouseMove);
      document.removeEventListener("mouseup", onMouseUp);
      document.body.style.cursor = "default";
      document.body.style.userSelect = "auto";
    };

    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("mouseup", onMouseUp);
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
  };

  const columns = [
    { key: "project", label: "Project Name" },
    { key: "category", label: "Category" },
    { key: "status", label: "Status" },
    { key: "budget", label: "Budget" },
    { key: "proposals", label: "Proposals / Duration" },
  ];

  return (
    <div className="bg-white dark:bg-zinc-900 rounded-xl border border-slate-200/80 dark:border-zinc-800 shadow-2xs">
      <div className="overflow-x-auto min-h-[320px] pb-24">
        <table className="w-full text-left border-collapse table-fixed">
          <thead>
            <tr className="bg-slate-50/80 dark:bg-zinc-800/50 border-b border-slate-200/80 dark:border-zinc-800 text-[11px] font-extrabold uppercase tracking-wider text-slate-500 dark:text-zinc-400 select-none">
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  style={{ width: `${colWidths[col.key]}px` }}
                  className="py-3.5 px-4 font-bold relative group/th"
                >
                  <span className="truncate block">{col.label}</span>
                  {/* Resizer Handle */}
                  <div
                    onMouseDown={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      handleMouseDown(col.key, e.clientX);
                    }}
                    className={`absolute right-0 top-0 bottom-0 w-2.5 cursor-col-resize flex justify-center items-center group-hover/th:bg-brand-primary/20 transition-colors z-20 ${resizingCol === col.key ? "bg-brand-primary/30" : ""
                      }`}
                    title="Drag to resize column"
                  >
                    <div
                      className={`w-[2px] h-4 rounded-full transition-colors ${resizingCol === col.key
                        ? "bg-brand-primary"
                        : "bg-slate-300 dark:bg-zinc-700 group-hover/th:bg-brand-primary"
                        }`}
                    />
                  </div>
                </th>
              ))}
              <th scope="col" className="py-3.5 px-4 font-bold text-right w-[160px]">
                Action
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-zinc-800/60 text-xs font-semibold text-slate-700 dark:text-zinc-300">
            {projects.map((p, index) => {
              const projectState = getProjectState(p, orders, hiredProjects);
              const statusInfo = getProjectStatusTag(p, orders);
              const proposalCount = p.proposalCount || 0;

              return (
                <tr
                  key={p._id}
                  onClick={() => router.push(`/client/projects/${p._id}`)}
                  className="hover:bg-slate-50/60 dark:hover:bg-zinc-800/40 transition-colors cursor-pointer"
                >
                  <td
                    style={{ width: `${colWidths.project}px`, maxWidth: `${colWidths.project}px` }}
                    className="py-3.5 px-4 overflow-hidden"
                  >
                    <div className="font-bold text-slate-900 dark:text-zinc-50 text-base sm:text-[15px] truncate tracking-tight" title={p.title}>
                      {p.title}
                    </div>
                  </td>
                  <td
                    style={{ width: `${colWidths.category}px`, maxWidth: `${colWidths.category}px` }}
                    className="py-3.5 px-4 capitalize font-medium text-slate-600 dark:text-zinc-400 overflow-hidden"
                  >
                    <span className="truncate block" title={formatCategory(p.category)}>
                      {formatCategory(p.category)}
                    </span>
                  </td>
                  <td
                    style={{ width: `${colWidths.status}px`, maxWidth: `${colWidths.status}px` }}
                    className="py-3.5 px-4 overflow-hidden"
                  >
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wider bg-slate-100 dark:bg-zinc-800 text-slate-700 dark:text-zinc-300 truncate">
                      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${projectState === 'HIRED' ? 'bg-emerald-500' : projectState === 'HIRING' ? 'bg-brand-primary' : 'bg-slate-400'}`} />
                      <span className="truncate">{projectState === 'HIRED' ? 'IN PROGRESS' : projectState}</span>
                    </span>
                  </td>
                  <td
                    style={{ width: `${colWidths.budget}px`, maxWidth: `${colWidths.budget}px` }}
                    className="py-3.5 px-4 font-mono font-bold text-slate-900 dark:text-zinc-100 text-sm overflow-hidden"
                  >
                    <span className="truncate block">
                      ₹{p.budgetMax?.toLocaleString('en-IN') || "10,000"}
                    </span>
                  </td>
                  <td
                    style={{ width: `${colWidths.proposals}px`, maxWidth: `${colWidths.proposals}px` }}
                    className="py-3.5 px-4 text-slate-600 dark:text-zinc-400 overflow-hidden"
                  >
                    <span className="truncate block">
                      {projectState === 'HIRING' ? `${proposalCount} Proposals` : `${p.durationDays || 7} Days`}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right w-[160px]" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-1.5 relative">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (projectState === 'HIRED' && statusInfo.orderId) {
                            router.push(`/workroom/${statusInfo.orderId}`);
                          } else {
                            router.push(`/client/projects/${p._id}`);
                          }
                        }}
                        className="h-8 px-3 border border-slate-300 dark:border-zinc-700 hover:bg-slate-900 hover:text-white dark:hover:bg-zinc-100 dark:hover:text-zinc-900 rounded-md text-xs font-bold transition-all shadow-2xs cursor-pointer inline-flex items-center whitespace-nowrap"
                      >
                        {projectState === 'HIRED' ? 'Workroom' : 'View'}
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveMenuId(activeMenuId === p._id ? null : p._id);
                        }}
                        className="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-md border border-slate-200 dark:border-zinc-800 transition-colors cursor-pointer shrink-0"
                        title="More options"
                      >
                        <MoreVertical size={15} />
                      </button>

                      <AnimatePresence>
                        {activeMenuId === p._id && (
                          <>
                            <motion.div
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              exit={{ opacity: 0 }}
                              onClick={(e) => {
                                e.stopPropagation();
                                setActiveMenuId(null);
                              }}
                              className="fixed inset-0 z-40"
                            />
                            <motion.div
                              initial={{ opacity: 0, scale: 0.95, y: (index >= projects.length - 2 && projects.length > 2) ? 5 : -5 }}
                              animate={{ opacity: 1, scale: 1, y: 0 }}
                              exit={{ opacity: 0, scale: 0.95, y: (index >= projects.length - 2 && projects.length > 2) ? 5 : -5 }}
                              onClick={(e) => e.stopPropagation()}
                              className={`absolute right-0 w-48 bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-md shadow-xl z-50 p-1.5 text-left font-normal ${
                                index >= projects.length - 2 && projects.length > 2
                                  ? "bottom-full mb-1"
                                  : "top-9 mt-1"
                              }`}
                            >
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveMenuId(null);
                                  router.push(`/client/projects/edit?project=${p._id}`);
                                }}
                                className="w-full px-3 py-2 text-left text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800/80 flex items-center gap-2 rounded-md transition-colors cursor-pointer"
                              >
                                <Pencil size={14} className="text-slate-500 dark:text-zinc-400" />
                                <span>Edit Project</span>
                              </button>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  if (typeof window !== "undefined") {
                                    navigator.clipboard.writeText(`${window.location.origin}/client/projects/${p._id}`);
                                  }
                                  setCopiedId(p._id);
                                  setTimeout(() => setCopiedId(null), 2000);
                                  setActiveMenuId(null);
                                }}
                                className="w-full px-3 py-2 text-left text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800/80 flex items-center gap-2 rounded-md transition-colors cursor-pointer"
                              >
                                {copiedId === p._id ? (
                                  <Check size={14} className="text-emerald-500" />
                                ) : (
                                  <Copy size={14} className="text-slate-500 dark:text-zinc-400" />
                                )}
                                <span>{copiedId === p._id ? "Link Copied!" : "Copy Project Link"}</span>
                              </button>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveMenuId(null);
                                  closeProjectMutation.mutate(p._id);
                                }}
                                className="w-full px-3 py-2 text-left text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800/80 flex items-center gap-2 rounded-md transition-colors cursor-pointer"
                              >
                                <PauseCircle size={14} className="text-amber-500" />
                                <span>{p.status === 'closed' ? 'Re-open Post' : 'Pause Applications'}</span>
                              </button>

                              <div className="h-px bg-slate-100 dark:bg-zinc-800 my-1" />

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveMenuId(null);
                                  setDeleteTarget(p);
                                }}
                                className="w-full px-3 py-2 text-left text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-2 rounded-md transition-colors cursor-pointer"
                              >
                                <Trash2 size={14} className="text-rose-500" />
                                <span>Delete Project</span>
                              </button>
                            </motion.div>
                          </>
                        )}
                      </AnimatePresence>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default function ProjectsPage() {
  const router = useRouter();
  const { data: session } = useSession();

  React.useEffect(() => {
    window.scrollTo(0, 0);
    const savedViewMode = localStorage.getItem("clientProjectsViewMode");
    if (savedViewMode === "grid" || savedViewMode === "table") {
      setViewMode(savedViewMode);
    }
  }, []);
  const [statusFilter, setStatusFilter] = useState<string>("HIRING");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "budget_high" | "budget_low">("newest");
  const [isSortOpen, setIsSortOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "table">("grid");

  const handleViewModeChange = (mode: "grid" | "table") => {
    setViewMode(mode);
    localStorage.setItem("clientProjectsViewMode", mode);
  };
  const [hiredProjects, setHiredProjects] = useState<Record<string, boolean>>({});
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null);

  const [activeMenuId, setActiveMenuId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);
  const [deleteConfirmInput, setDeleteConfirmInput] = useState("");

  const { data: projectsData, isLoading: projectsLoading } = useMyProjects();
  const { data: ordersData, isLoading: ordersLoading } = useOrders('client');
  const deleteProjectMutation = useDeleteProject();
  const closeProjectMutation = useCloseProject();

  React.useEffect(() => {
    if (typeof window !== "undefined" && projectsData) {
      const newHired = { ...hiredProjects };
      projectsData.forEach((p: any) => {
        if (localStorage.getItem("project_hired_" + p._id)) {
          newHired[p._id] = true;
        }
      });
      setHiredProjects(newHired);
    }
  }, [projectsData]);

  const projects = projectsData || [];
  const orders = ordersData?.data || [];
  const loading = projectsLoading || ordersLoading;

  // Counts for Top State Filter Tabs
  const counts = {
    ALL: projects.length,
    HIRING: projects.filter(p => getProjectState(p, orders, hiredProjects) === 'HIRING').length,
    HIRED: projects.filter(p => getProjectState(p, orders, hiredProjects) === 'HIRED').length,
    DRAFT: projects.filter(p => getProjectState(p, orders, hiredProjects) === 'DRAFT').length,
    COMPLETED: projects.filter(p => getProjectState(p, orders, hiredProjects) === 'COMPLETED').length,
  };

  const filteredProjects = projects.filter(p => {
    const state = getProjectState(p, orders, hiredProjects);
    const matchesState = statusFilter === "ALL" ? true : state === statusFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch = !q ? true : (
      p.title?.toLowerCase().includes(q) ||
      p.description?.toLowerCase().includes(q) ||
      p.category?.toLowerCase().includes(q) ||
      p.skillsRequired?.some((s: string) => s.toLowerCase().includes(q))
    );
    return matchesState && matchesSearch;
  }).sort((a, b) => {
    if (sortBy === "oldest") {
      return new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime();
    }
    if (sortBy === "budget_high") {
      return (b.budgetMax || 0) - (a.budgetMax || 0);
    }
    if (sortBy === "budget_low") {
      return (a.budgetMax || 0) - (b.budgetMax || 0);
    }
    return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
  });

  return (
    <div className="min-h-screen bg-[#FBFCFF] dark:bg-zinc-950 text-slate-800 font-plus-jakarta pb-8">
      <main className="max-w-[1440px] mx-auto px-4 sm:px-6 md:px-8 lg:px-10 pt-4 sm:pt-6">
        {/* Page Header */}
        <div className="pb-4 border-b border-slate-200/80 dark:border-zinc-800 mb-4 sm:mb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-zinc-50 tracking-tight">Posted Projects</h1>
            <p className="text-body-sm text-slate-500 dark:text-zinc-400 font-medium mt-1">
              Manage your posted projects, track proposals, and launch workrooms.
            </p>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Button
              type="button"
              onClick={() => router.push("/client/projects/create")}
              className="w-full sm:w-auto h-10 flex items-center justify-center gap-1.5 px-4 bg-brand-primary hover:bg-brand-primary-hover text-white rounded-md font-bold text-sm shadow-2xs transition-all cursor-pointer border-none"
            >
              <Plus size={15} strokeWidth={2.5} />
              <span>New Project</span>
            </Button>
          </div>
        </div>

        {/* Quick State Filter Tabs & Control Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3.5 pb-3.5 mb-5 border-b border-slate-200/60 dark:border-zinc-800">
          {/* Left: State Tabs */}
          <div className="flex items-center gap-2 overflow-x-auto scrollbar-none py-1">
            {[
              { id: "HIRING", label: "Hiring", count: counts.HIRING },
              { id: "HIRED", label: "In Progress", count: counts.HIRED },
              { id: "DRAFT", label: "Drafts", count: counts.DRAFT },
              { id: "COMPLETED", label: "Completed", count: counts.COMPLETED },
            ].map((tab) => {
              const isActive = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setStatusFilter(tab.id)}
                  className={`h-10 px-3.5 flex items-center gap-2 rounded-md text-sm font-semibold transition-all cursor-pointer shrink-0 border ${isActive
                    ? "bg-brand-primary/10 dark:bg-brand-primary/20 text-brand-primary dark:text-brand-primary-light font-bold border-transparent"
                    : "bg-white dark:bg-zinc-900 border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800/80 shadow-2xs"
                    }`}
                >
                  <span>{tab.label}</span>
                  <span className={`text-xs font-semibold tabular-nums ${isActive
                    ? "text-brand-primary dark:text-brand-primary-light"
                    : "text-slate-500 dark:text-zinc-400"
                    }`}>
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Right: Search, Sort & View Mode Controls */}
          <div className="flex items-center gap-3 shrink-0 self-end sm:self-auto flex-wrap sm:flex-nowrap">
            {/* Search Input Bar */}
            <div className="h-10 px-3.5 flex items-center gap-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-md text-sm font-semibold text-slate-900 dark:text-zinc-100 shadow-2xs transition-all w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                placeholder="Search projects..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-transparent text-sm font-semibold text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 font-normal outline-none"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery("")}
                  className="text-slate-400 hover:text-slate-600 dark:hover:text-zinc-200 cursor-pointer ml-1"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Sort Dropdown */}
            <div className="relative shrink-0">
              <button
                type="button"
                onClick={() => setIsSortOpen(!isSortOpen)}
                className="h-10 px-3.5 flex items-center gap-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-md text-sm font-bold text-slate-900 dark:text-zinc-100 hover:bg-slate-50 dark:hover:bg-zinc-800/80 shadow-2xs cursor-pointer shrink-0"
              >
                <ArrowUpDown size={15} className="text-slate-500 shrink-0" />
                <span>
                  {sortBy === "newest" ? "Newest" : sortBy === "oldest" ? "Oldest" : sortBy === "budget_high" ? "Budget: High to Low" : "Budget: Low to High"}
                </span>
                <ChevronDown className={`w-3.5 h-3.5 text-slate-500 transition-transform duration-200 ${isSortOpen ? "rotate-180" : ""}`} />
              </button>

              <AnimatePresence>
                {isSortOpen && (
                  <>
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      onClick={() => setIsSortOpen(false)}
                      className="fixed inset-0 z-40"
                    />
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.95 }}
                      className="absolute right-0 top-full mt-2 w-52 bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 shadow-2xl rounded-md z-50 overflow-hidden"
                    >
                      <div className="p-1.5 flex flex-col gap-0.5">
                        {[
                          { id: "newest", label: "Newest arrivals" },
                          { id: "oldest", label: "Oldest arrivals" },
                          { id: "budget_high", label: "Budget: High to Low" },
                          { id: "budget_low", label: "Budget: Low to High" },
                        ].map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => {
                              setSortBy(opt.id as any);
                              setIsSortOpen(false);
                            }}
                            className={`w-full text-left px-4 py-2.5 rounded-md text-sm font-semibold transition-all flex items-center justify-between cursor-pointer ${sortBy === opt.id
                              ? "text-brand-primary dark:text-brand-primary-light bg-brand-primary/10 dark:bg-brand-primary/20 font-bold"
                              : "text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800"
                              }`}
                          >
                            <span>{opt.label}</span>
                            {sortBy === opt.id && <Check className="w-3.5 h-3.5 text-brand-primary dark:text-brand-primary-light" />}
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            {/* Grid / Table View Mode Toggle (Muted Segmented Pill) */}
            <div className="flex items-center gap-1 bg-slate-100/90 dark:bg-zinc-900/90 p-1 rounded-md border border-slate-200/80 dark:border-zinc-800 shadow-2xs shrink-0">
              <button
                type="button"
                onClick={() => handleViewModeChange("grid")}
                className={`p-1.5 rounded-[4px] transition-all cursor-pointer ${viewMode === "grid"
                  ? "bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 shadow-2xs border border-slate-200/80 dark:border-zinc-700/80"
                  : "text-slate-400 dark:text-zinc-500 hover:text-slate-700 dark:hover:text-zinc-300"
                  }`}
                title="Grid view"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleViewModeChange("table")}
                className={`p-1.5 rounded-[4px] transition-all cursor-pointer ${viewMode === "table"
                  ? "bg-white dark:bg-zinc-800 text-slate-900 dark:text-zinc-100 shadow-2xs border border-slate-200/80 dark:border-zinc-700/80"
                  : "text-slate-400 dark:text-zinc-500 hover:text-slate-700 dark:hover:text-zinc-300"
                  }`}
                title="Table view"
              >
                <TableIcon className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Main Projects Feed (Grid or Table View) */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <ClientProjectCardSkeleton key={i} />
            ))}
          </div>
        ) : filteredProjects.length === 0 ? (
          <div className="py-2 bg-slate-50/50 dark:bg-zinc-900/50 rounded-md border border-slate-200/60 dark:border-zinc-800">
            <EmptyState
              showGlow={false}
              imageSrc="/images/empty-projects.png"
              title="No matching projects"
              description={`You don't have any projects in this category.\nStart by posting a new project.`}
              actionLabel="Post a New Project"
              actionHref="/client/projects/create"
            />
          </div>
        ) : viewMode === "table" ? (
          <ProjectTableView
            projects={filteredProjects}
            orders={orders}
            hiredProjects={hiredProjects}
            activeMenuId={activeMenuId}
            setActiveMenuId={setActiveMenuId}
            copiedId={copiedId}
            setCopiedId={setCopiedId}
            setDeleteTarget={setDeleteTarget}
            closeProjectMutation={closeProjectMutation}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
            {filteredProjects.map((p, i) => {
              const projectState = getProjectState(p, orders, hiredProjects);
              const statusInfo = getProjectStatusTag(p, orders);
              const isMenuOpen = activeMenuId === p._id;
              const proposalCount = p.proposalCount || 0;

              const cardStyles = {
                HIRING: "bg-white dark:bg-zinc-950 p-5 sm:p-6 border border-slate-200/90 dark:border-zinc-800 shadow-xs hover:shadow-md",
                HIRED: "bg-emerald-50/20 dark:bg-zinc-900/40 p-5 sm:p-6 border border-emerald-200/60 dark:border-emerald-900/40 shadow-2xs hover:shadow-xs",
                DRAFT: "bg-amber-50/15 dark:bg-zinc-900/30 p-5 sm:p-6 border border-amber-200/60 dark:border-amber-900/40 shadow-none hover:shadow-2xs",
                COMPLETED: "bg-slate-50/60 dark:bg-zinc-900/20 p-5 sm:p-6 border border-slate-200/60 dark:border-zinc-800/60 opacity-80 hover:opacity-100 shadow-none",
              };

              const badgeStyles = {
                HIRING: "bg-brand-primary/10 text-brand-primary dark:bg-brand-primary/20 dark:text-brand-primary-light border border-brand-primary/25",
                HIRED: "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400",
                DRAFT: "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400",
                COMPLETED: "bg-slate-100 text-slate-600 dark:bg-zinc-800 dark:text-zinc-400",
              };

              const dotStyles = {
                HIRING: "bg-brand-primary",
                HIRED: "bg-emerald-500",
                DRAFT: "bg-amber-500",
                COMPLETED: "bg-slate-400",
              };

              const metricColorStyles = {
                HIRING: "text-slate-900 dark:text-zinc-50",
                HIRED: "text-emerald-600 dark:text-emerald-400",
                DRAFT: "text-amber-600 dark:text-amber-400",
                COMPLETED: "text-slate-600 dark:text-zinc-400",
              };

              return (
                <motion.div
                  key={p._id}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04 }}
                  onClick={() => router.push(`/client/projects/${p._id}`)}
                  className={`rounded-xl transition-all duration-300 cursor-pointer group flex flex-col justify-between h-full ${cardStyles[projectState]}`}
                >
                  <div>
                    {/* Top Row: Category on left, Status & Menu on right */}
                    <div className="flex items-center justify-between gap-2 mb-3.5 sm:mb-4 flex-wrap">
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 dark:text-zinc-400 capitalize">
                        <Folder className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-500 shrink-0" />
                        <span>{formatCategory(p.category)}</span>
                      </div>

                      <div className="flex items-center gap-2 text-xs font-medium relative">
                        <span className={`px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-md text-[11px] sm:text-xs font-bold uppercase tracking-wider flex items-center gap-1.5 ${badgeStyles[projectState]}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${dotStyles[projectState]}`} />
                          <span>{projectState === 'HIRED' ? 'IN PROGRESS' : projectState}</span>
                        </span>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveMenuId(isMenuOpen ? null : p._id);
                          }}
                          className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-zinc-200 hover:bg-slate-100 dark:hover:bg-zinc-800 rounded-md transition-colors cursor-pointer shrink-0"
                        >
                          <MoreVertical size={16} />
                        </button>

                        {/* Dropdown Menu */}
                        <AnimatePresence>
                          {isMenuOpen && (
                            <>
                              <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                exit={{ opacity: 0 }}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setActiveMenuId(null);
                                }}
                                className="fixed inset-0 z-40"
                              />
                              <motion.div
                                initial={{ opacity: 0, scale: 0.95, y: 5 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                exit={{ opacity: 0, scale: 0.95, y: 5 }}
                                onClick={(e) => e.stopPropagation()}
                                className="absolute right-0 top-7 w-48 bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-md shadow-xl z-50 p-1.5 text-left"
                              >
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setActiveMenuId(null);
                                    router.push(`/client/projects/edit?project=${p._id}`);
                                  }}
                                  className="w-full px-3 py-2 text-left text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800/80 flex items-center gap-2 rounded-md transition-colors cursor-pointer"
                                >
                                  <Pencil size={14} className="text-slate-500 dark:text-zinc-400" />
                                  <span>Edit Project</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    if (typeof window !== "undefined") {
                                      navigator.clipboard.writeText(`${window.location.origin}/client/projects/${p._id}`);
                                    }
                                    setCopiedId(p._id);
                                    setTimeout(() => setCopiedId(null), 2000);
                                    setActiveMenuId(null);
                                  }}
                                  className="w-full px-3 py-2 text-left text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800/80 flex items-center gap-2 rounded-md transition-colors cursor-pointer"
                                >
                                  {copiedId === p._id ? (
                                    <Check size={14} className="text-emerald-500" />
                                  ) : (
                                    <Copy size={14} className="text-slate-500 dark:text-zinc-400" />
                                  )}
                                  <span>{copiedId === p._id ? "Link Copied!" : "Copy Project Link"}</span>
                                </button>

                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setActiveMenuId(null);
                                    closeProjectMutation.mutate(p._id);
                                  }}
                                  className="w-full px-3 py-2 text-left text-xs font-semibold text-slate-700 dark:text-zinc-200 hover:bg-slate-50 dark:hover:bg-zinc-800/80 flex items-center gap-2 rounded-md transition-colors cursor-pointer"
                                >
                                  <PauseCircle size={14} className="text-amber-500" />
                                  <span>{p.status === 'closed' ? 'Re-open Post' : 'Pause Applications'}</span>
                                </button>

                                <div className="h-px bg-slate-100 dark:bg-zinc-800 my-1" />

                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setActiveMenuId(null);
                                    setDeleteTarget(p);
                                  }}
                                  className="w-full px-3 py-2 text-left text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-2 rounded-md transition-colors cursor-pointer"
                                >
                                  <Trash2 size={14} className="text-rose-500" />
                                  <span>Delete Project</span>
                                </button>
                              </motion.div>
                            </>
                          )}
                        </AnimatePresence>
                      </div>
                    </div>

                    {/* Title */}
                    <div className="mb-1.5 sm:mb-2">
                      <h3 className="text-sm sm:text-base md:text-lg font-bold text-slate-900 dark:text-zinc-100 truncate group-hover:text-brand-primary dark:group-hover:text-brand-primary-light transition-colors leading-snug tracking-tight mb-1">
                        {p.title}
                      </h3>
                      {projectState === 'DRAFT' && (
                        <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
                          Not published yet
                        </span>
                      )}
                    </div>

                    {/* Description */}
                    <p className={`text-xs sm:text-sm text-slate-600 dark:text-zinc-300 font-normal leading-relaxed break-words ${projectState === 'COMPLETED' ? 'line-clamp-1 mb-3' : 'truncate mb-3.5 sm:mb-4'}`}>
                      {stripHtmlTags(p.description)}
                    </p>

                    {/* Skill Tags */}
                    <div className="flex items-center gap-1.5 sm:gap-2 mb-3.5 sm:mb-4 overflow-hidden flex-nowrap h-7">
                      {(p.skillsRequired || []).map((skill: string) => (
                        <span key={skill} className="px-2.5 py-0.5 sm:px-3 sm:py-1 bg-slate-100/90 dark:bg-zinc-800/60 text-xs font-medium text-slate-700 dark:text-zinc-300 rounded-md whitespace-nowrap shrink-0">
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div>
                    <hr className="border-slate-100 dark:border-zinc-800/80 mb-3 sm:mb-4" />

                    {/* Bottom Metrics & Actions */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
                      <div className="grid grid-cols-2 sm:flex items-center justify-center sm:justify-start gap-2 py-1 sm:py-0 border-b border-slate-100 dark:border-zinc-800/80 sm:border-b-0">
                        <div className="flex items-center justify-center sm:justify-start">
                          <span className={`text-base sm:text-lg font-bold font-mono tracking-tight ${metricColorStyles[projectState]}`}>
                            ₹{p.budgetMax?.toLocaleString('en-IN') || "10,000"}
                          </span>
                        </div>

                        <span className="hidden sm:inline text-slate-300 dark:text-zinc-700 font-normal">·</span>

                        <div className="flex items-center justify-center sm:justify-start border-l border-slate-100 dark:border-zinc-800/80 sm:border-l-0 pl-2 sm:pl-0">
                          {projectState === 'HIRED' ? (() => {
                            const dueParts = getFormattedDueDateParts(p, orders);
                            const matchingOrder = orders.find((o: any) =>
                              (o.projectId?._id === p._id) || (o.projectId === p._id)
                            );
                            const projAny = p as any;
                            const sellerObj = matchingOrder?.sellerId || matchingOrder?.seller || projAny.hiredSeller;
                            const sellerIdVal = typeof sellerObj === 'object' ? (sellerObj._id || sellerObj.id || sellerObj.userId) : (typeof sellerObj === 'string' ? sellerObj : (projAny.hiredSellerId || projAny.sellerId));
                            const rawName = (typeof sellerObj === 'object' ? (sellerObj.name || sellerObj.username || sellerObj.firstName) : null) || projAny.hiredSellerName || "Freelancer";
                            const sellerAvatar = (typeof sellerObj === 'object' ? (sellerObj.profileImage || sellerObj.avatar) : null) || projAny.hiredSellerAvatar;
                            const firstName = rawName.split(" ")[0] || "Freelancer";
                            const targetProfileId = sellerIdVal || "demo-seller";

                            return (
                              <div className="flex items-center gap-2 flex-wrap justify-center sm:justify-start">
                                <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-slate-500 dark:text-zinc-400">
                                  <Clock className="w-3.5 h-3.5 text-slate-400 dark:text-zinc-500 shrink-0" />
                                  <span>{dueParts.daysLeftStr}</span>
                                </span>

                                <span className="hidden sm:inline text-slate-300 dark:text-zinc-700 font-normal">·</span>

                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    router.push(`/profile/seller/${targetProfileId}`);
                                  }}
                                  title={`View ${rawName}'s Profile`}
                                  className="hidden sm:flex items-center gap-1.5 text-xs font-semibold text-slate-900 hover:text-slate-700 dark:text-zinc-100 dark:hover:text-zinc-300 group/seller transition-colors cursor-pointer shrink-0"
                                >
                                  {sellerAvatar ? (
                                    <img src={sellerAvatar} alt={rawName} className="w-5.5 h-5.5 rounded-full object-cover shrink-0 ring-1 ring-slate-200 dark:ring-zinc-700 group-hover/seller:ring-slate-400 transition-all" />
                                  ) : (
                                    <div className="w-5.5 h-5.5 rounded-full bg-slate-800 dark:bg-zinc-700 text-white font-bold text-[10px] flex items-center justify-center shrink-0 shadow-2xs">
                                      {firstName.charAt(0).toUpperCase()}
                                    </div>
                                  )}
                                  <span className="group-hover/seller:underline truncate max-w-[80px] sm:max-w-[90px]">{firstName}</span>
                                </button>
                              </div>
                            );
                          })() : projectState === 'COMPLETED' ? (
                            <span className="text-xs sm:text-sm font-medium text-slate-500 dark:text-zinc-400">
                              Completed {formatDateShort(p.updatedAt)}
                            </span>
                          ) : projectState === 'DRAFT' ? (
                            <span className="text-xs sm:text-sm font-medium text-slate-500 dark:text-zinc-400">
                              Draft
                            </span>
                          ) : (
                            <span className="text-xs sm:text-sm font-medium text-slate-500 dark:text-zinc-400 font-mono tracking-tight">
                              {p.durationDays || 7} Days
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-3 w-full sm:w-auto shrink-0">
                        {projectState === 'HIRING' && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              router.push(`/client/projects/${p._id}`);
                            }}
                            className="relative w-full sm:w-auto h-10 sm:h-9 px-4 rounded-md text-xs font-bold transition-all flex items-center justify-center cursor-pointer border border-brand-primary text-brand-primary dark:text-brand-primary-light bg-transparent hover:bg-brand-primary hover:text-white dark:hover:bg-brand-primary dark:hover:text-white shadow-2xs"
                          >
                            <span>
                              {proposalCount === 0 ? "No Proposals Yet" : "View Proposals"}
                            </span>
                            {proposalCount > 0 && (
                              <span className="absolute -top-2 -right-2 px-1.5 min-w-[20px] h-[20px] rounded-full bg-brand-primary-hover dark:bg-zinc-100 text-white dark:text-zinc-900 text-[11px] font-extrabold flex items-center justify-center shadow-2xs border-2 border-white dark:border-zinc-950 leading-none">
                                {proposalCount}
                              </span>
                            )}
                          </button>
                        )}

                        {projectState === 'HIRED' && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (statusInfo.orderId) {
                                router.push(`/workroom/${statusInfo.orderId}`);
                              } else {
                                router.push(`/client/projects/${p._id}`);
                              }
                            }}
                            className="w-full sm:w-auto h-10 sm:h-9 px-4 border border-emerald-600 dark:border-emerald-500 text-emerald-600 dark:text-emerald-400 bg-transparent hover:bg-emerald-600 dark:hover:bg-emerald-600 hover:text-white dark:hover:text-white rounded-md text-xs font-bold transition-all shadow-2xs flex items-center justify-center cursor-pointer shrink-0"
                          >
                            <span>Open Workroom</span>
                          </button>
                        )}

                        {projectState === 'DRAFT' && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              router.push(`/client/projects/edit?project=${p._id}`);
                            }}
                            className="w-full sm:w-auto h-10 sm:h-9 px-4 border border-amber-600 dark:border-amber-500 text-amber-600 dark:text-amber-400 bg-transparent hover:bg-amber-600 dark:hover:bg-amber-600 hover:text-white dark:hover:text-white rounded-md text-xs font-bold transition-all shadow-2xs flex items-center justify-center cursor-pointer"
                          >
                            <span>Continue Editing</span>
                          </button>
                        )}

                        {projectState === 'COMPLETED' && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              router.push(`/client/projects/${p._id}`);
                            }}
                            className="w-full sm:w-auto h-10 sm:h-9 px-4 border border-slate-300 dark:border-zinc-700 text-slate-700 dark:text-zinc-300 bg-transparent hover:bg-slate-900 dark:hover:bg-zinc-100 hover:text-white dark:hover:text-zinc-900 rounded-md text-xs font-bold transition-colors flex items-center justify-center cursor-pointer shadow-2xs"
                          >
                            <span>View Project</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}

        {/* Delete Confirmation Modal */}
        <AnimatePresence>
          {deleteTarget && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => {
                  setDeleteTarget(null);
                  setDeleteConfirmInput("");
                }}
                className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
              />
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 10 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 10 }}
                className="relative bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-xl p-6 shadow-2xl max-w-md w-full z-10"
              >
                <div className="flex items-center gap-3 text-rose-600 dark:text-rose-500 mb-3">
                  <div className="w-10 h-10 rounded-full bg-rose-50 dark:bg-rose-950/50 flex items-center justify-center shrink-0">
                    <Trash2 size={20} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-zinc-100">Delete Project</h3>
                    <p className="text-xs text-slate-500 dark:text-zinc-400 font-medium">This action cannot be undone.</p>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-slate-600 dark:text-zinc-300 mb-4 font-normal leading-relaxed">
                  Are you sure you want to delete <span className="font-semibold text-slate-900 dark:text-zinc-100 break-words break-all">"{deleteTarget.title}"</span>? All proposals attached to this project post will be permanently removed.
                </p>

                <div className="mb-6 space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700 dark:text-zinc-300">
                    Type <span className="font-bold text-rose-600 dark:text-rose-400 select-all font-mono">Delete this Project</span> to confirm:
                  </label>
                  <input
                    type="text"
                    placeholder='Type "Delete this Project"'
                    value={deleteConfirmInput}
                    onChange={(e) => setDeleteConfirmInput(e.target.value)}
                    className="w-full h-10 px-3 text-xs bg-slate-50 dark:bg-zinc-800/60 border border-slate-200 dark:border-zinc-700 rounded-md text-slate-900 dark:text-zinc-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-rose-500/30 focus:border-rose-500 transition-all font-medium"
                  />
                </div>

                <div className="flex items-center justify-end gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setDeleteTarget(null);
                      setDeleteConfirmInput("");
                    }}
                    className="h-9 px-4 rounded-md border border-slate-200 dark:border-zinc-800 text-xs font-semibold text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={deleteConfirmInput.trim() !== "Delete this Project" || deleteProjectMutation.isPending}
                    onClick={() => {
                      deleteProjectMutation.mutate(deleteTarget._id, {
                        onSuccess: () => {
                          setDeleteTarget(null);
                          setDeleteConfirmInput("");
                        }
                      });
                    }}
                    className="h-9 px-4 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-all flex items-center gap-1.5 shadow-sm cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    {deleteProjectMutation.isPending && <Loader2 size={14} className="animate-spin" />}
                    <span>{deleteProjectMutation.isPending ? "Deleting..." : "Yes, Delete"}</span>
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}