import React, { useState, useMemo } from "react";
import { Search, SlidersHorizontal, ChevronDown, ChevronRight, Briefcase, Pencil, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

interface ServiceProps {
  gigs: any[];
  onRefresh?: () => Promise<void>;
  readOnly?: boolean;
}

export default function ServicesSection({ gigs, readOnly = false }: ServiceProps) {
  const router = useRouter();

  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [selectedSort, setSelectedSort] = useState("recent");
  const [showFilters, setShowFilters] = useState(false);
  const [isCategoryOpen, setIsCategoryOpen] = useState(false);
  const [isSortOpen, setIsSortOpen] = useState(false);

  // Dynamically extract categories from the seller's actual gigs list
  const categories = useMemo(() => {
    const uniqueMap = new Map<string, string>();
    (gigs || []).forEach((g: any) => {
      if (g.category && typeof g.category === "string" && g.category.trim()) {
        const cat = g.category.trim();
        uniqueMap.set(cat.toLowerCase(), cat);
      }
    });
    const derived = Array.from(uniqueMap.values()).map((catName) => ({
      id: catName,
      label: catName,
    }));

    return [{ id: "all", label: "All Categories" }, ...derived];
  }, [gigs]);

  const sortOptions = [
    { id: "recent", label: "Newest First" },
    { id: "price-low", label: "Price: Low to High" },
    { id: "price-high", label: "Price: High to Low" },
    { id: "title-asc", label: "Title: A to Z" },
  ];

  const filteredGigs = useMemo(() => {
    return (gigs || [])
      .filter((g: any) => {
        const matchSearch =
          !search ||
          g.title?.toLowerCase().includes(search.toLowerCase()) ||
          g.category?.toLowerCase().includes(search.toLowerCase()) ||
          g.description?.toLowerCase().includes(search.toLowerCase());

        const matchCategory =
          selectedCategory === "all" ||
          (g.category && g.category.trim().toLowerCase() === selectedCategory.trim().toLowerCase());

        return matchSearch && matchCategory;
      })
      .sort((a: any, b: any) => {
        const priceA = a.basicPackage?.price || a.startingPrice || 0;
        const priceB = b.basicPackage?.price || b.startingPrice || 0;
        if (selectedSort === "price-low") return priceA - priceB;
        if (selectedSort === "price-high") return priceB - priceA;
        if (selectedSort === "title-asc") return (a.title || "").localeCompare(b.title || "");
        return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
      });
  }, [gigs, search, selectedCategory, selectedSort]);

  const sectionTitleClass = "text-lg sm:text-xl font-bold text-slate-900 dark:text-zinc-100 tracking-tight mb-0";

  return (
    <div className="flex flex-col w-full font-plus-jakarta">
      {/* Section Header with Pencil Manage Action */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 w-full border-b border-slate-100 dark:border-zinc-800 pb-4 mb-4">
        <div className="flex items-center gap-2.5">
          <h2 className={sectionTitleClass}>Services</h2>
          <span className="text-xs font-extrabold px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-zinc-800 text-slate-600 dark:text-zinc-300">
            {filteredGigs.length}
          </span>
        </div>

        {!readOnly && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setShowFilters(!showFilters);
                setIsCategoryOpen(false);
                setIsSortOpen(false);
              }}
              className={`h-9 px-3.5 flex items-center gap-2 rounded-md text-xs font-bold transition-all cursor-pointer ${
                showFilters
                  ? "bg-[#E5F0FF] text-[#0066FF] border border-[#99C2FF] dark:bg-blue-950/70 dark:text-[#3385FF] dark:border-blue-900"
                  : "bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 text-slate-700 dark:text-zinc-300 hover:bg-slate-50 dark:hover:bg-zinc-800/80 shadow-2xs"
              }`}
            >
              <Pencil size={14} className="text-slate-500 dark:text-zinc-400 shrink-0" />
              <span>Manage</span>
            </button>
          </div>
        )}
      </div>

      {/* Expandable Filter Toolbar with Save Button */}
      {showFilters && (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-6 p-3.5 bg-slate-50/80 dark:bg-zinc-900/60 border border-slate-200/80 dark:border-zinc-800 rounded-xl animate-in fade-in slide-in-from-top-2">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 w-4 h-4" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search services..."
              className="w-full pl-10 pr-4 py-2 h-9 bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-md text-xs font-medium text-slate-800 dark:text-zinc-100 placeholder-slate-400 focus:outline-none focus:border-blue-500 transition-all shadow-2xs"
            />
          </div>

          {/* Dynamic Category Filter Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setIsCategoryOpen(!isCategoryOpen);
                setIsSortOpen(false);
              }}
              className="h-9 px-3.5 flex items-center gap-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-md text-xs font-bold text-slate-900 dark:text-zinc-100 hover:bg-slate-50 dark:hover:bg-zinc-800 shadow-2xs cursor-pointer shrink-0"
            >
              <SlidersHorizontal size={14} className="text-slate-500 shrink-0" />
              <span className="truncate max-w-[140px]">
                {categories.find((c) => c.id.toLowerCase() === selectedCategory.toLowerCase())?.label || "Category"}
              </span>
              <ChevronDown size={13} className={`text-slate-400 transition-transform duration-200 shrink-0 ${isCategoryOpen ? "rotate-180" : ""}`} />
            </button>

            {isCategoryOpen && (
              <div className="absolute right-0 mt-1.5 w-56 bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-xl shadow-xl p-1.5 z-50 animate-in fade-in slide-in-from-top-2 text-left">
                {categories.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setSelectedCategory(c.id);
                      setIsCategoryOpen(false);
                    }}
                    className={`w-full px-3 py-2 rounded-lg text-left text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer border-0 ${
                      selectedCategory.toLowerCase() === c.id.toLowerCase()
                        ? "text-[#0066FF] dark:text-[#3385FF] bg-[#E5F0FF]/80 dark:bg-blue-950/50 font-bold"
                        : "hover:bg-slate-50 dark:hover:bg-zinc-800/80 text-slate-700 dark:text-zinc-300"
                    }`}
                  >
                    <span className="truncate pr-2">{c.label}</span>
                    {selectedCategory.toLowerCase() === c.id.toLowerCase() && <span className="text-[#0066FF] font-bold shrink-0">✓</span>}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Sort Filter Dropdown */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setIsSortOpen(!isSortOpen);
                setIsCategoryOpen(false);
              }}
              className="h-9 px-3.5 flex items-center gap-2 bg-white dark:bg-zinc-900 border border-slate-200 dark:border-zinc-800 rounded-md text-xs font-bold text-slate-900 dark:text-zinc-100 hover:bg-slate-50 dark:hover:bg-zinc-800 shadow-2xs cursor-pointer shrink-0"
            >
              <SlidersHorizontal size={14} className="text-slate-500 shrink-0" />
              <span className="truncate max-w-[130px]">{sortOptions.find((s) => s.id === selectedSort)?.label || "Sort"}</span>
              <ChevronDown size={13} className={`text-slate-400 transition-transform duration-200 shrink-0 ${isSortOpen ? "rotate-180" : ""}`} />
            </button>

            {isSortOpen && (
              <div className="absolute right-0 mt-1.5 w-48 bg-white dark:bg-zinc-900 border border-slate-200/90 dark:border-zinc-800 rounded-xl shadow-xl p-1.5 z-50 animate-in fade-in slide-in-from-top-2 text-left">
                {sortOptions.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      setSelectedSort(s.id);
                      setIsSortOpen(false);
                    }}
                    className={`w-full px-3 py-2 rounded-lg text-left text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer border-0 ${
                      selectedSort === s.id
                        ? "text-[#0066FF] dark:text-[#3385FF] bg-[#E5F0FF]/80 dark:bg-blue-950/50 font-bold"
                        : "hover:bg-slate-50 dark:hover:bg-zinc-800/80 text-slate-700 dark:text-zinc-300"
                    }`}
                  >
                    <span>{s.label}</span>
                    {selectedSort === s.id && <span className="text-[#0066FF] font-bold">✓</span>}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Save Button inside Options */}
          <button
            type="button"
            onClick={() => {
              setShowFilters(false);
              toast.success("Services view preferences saved!");
            }}
            className="h-9 px-4 flex items-center gap-1.5 rounded-md text-xs font-bold bg-[#0066FF] text-white hover:bg-blue-600 transition-colors cursor-pointer shadow-2xs shrink-0 border-0"
          >
            <Save size={14} className="shrink-0" />
            <span>Save</span>
          </button>
        </div>
      )}

      {/* Services Grid Display (Optimized Compact Cards) */}
      <div className="w-full">
        {filteredGigs && filteredGigs.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4.5 w-full">
            {filteredGigs.map((gig: any, idx: number) => {
              const startingPrice = gig.basicPackage?.price || gig.startingPrice || 150;
              const imgUrl = gig.coverImage || (gig.images && gig.images[0]) || "";
              const category = gig.category || "Service";

              return (
                <div
                  key={gig._id || idx}
                  onClick={() => router.push(readOnly ? `/service/${gig._id || gig.id}` : `/service/${gig._id || gig.id}?from=seller`)}
                  className="w-full bg-white dark:bg-zinc-900 border border-slate-200/80 dark:border-zinc-800 rounded-xl overflow-hidden flex flex-col justify-between shadow-2xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 group cursor-pointer"
                >
                  <div>
                    {/* Optimized Thumbnail Height */}
                    <div className="h-36 w-full relative overflow-hidden bg-slate-100 dark:bg-zinc-800">
                      <img
                        src={imgUrl || "https://images.unsplash.com/photo-1460925895917-afdab827c52f?q=80&w=400&auto=format&fit=crop"}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        alt={gig.title}
                      />
                      <span className="absolute top-2.5 left-2.5 bg-slate-900/85 backdrop-blur-md text-white text-[9px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded shadow-xs max-w-[85%] truncate">
                        {category}
                      </span>
                    </div>

                    {/* Card Content Body with Clean Title Only */}
                    <div className="p-3.5 sm:p-4">
                      <h3 className="text-xs sm:text-sm font-bold text-slate-900 dark:text-zinc-100 group-hover:text-[#0066FF] transition-colors leading-snug">
                        {gig.title}
                      </h3>
                    </div>
                  </div>

                  {/* Compact Card Footer */}
                  <div className="px-3.5 sm:px-4 py-2.5 bg-slate-50/60 dark:bg-zinc-900/60 border-t border-slate-100 dark:border-zinc-800 flex items-center justify-between">
                    <div className="flex flex-col">
                      <span className="text-[9px] font-bold text-slate-400 dark:text-zinc-500 uppercase tracking-wider">Starting At</span>
                      <span className="font-mono tabular-nums text-sm sm:text-base font-black text-slate-900 dark:text-zinc-100">
                        ₹{startingPrice.toLocaleString("en-IN")}
                      </span>
                    </div>
                    <span className="text-xs font-bold text-[#0066FF] dark:text-[#3385FF] group-hover:underline flex items-center gap-1">
                      <span>View Details</span>
                      <ChevronRight size={13} />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-10 px-4 text-center bg-slate-50 dark:bg-zinc-900/30 rounded-2xl border border-dashed border-slate-200 dark:border-zinc-800 gap-2.5">
            <div className="w-10 h-10 bg-white dark:bg-zinc-800 rounded-full flex items-center justify-center shadow-sm border border-slate-100 dark:border-zinc-700">
              <Briefcase className="w-4 h-4 text-slate-400" />
            </div>
            <p className="text-xs font-bold text-slate-700 dark:text-zinc-300">No services match your search or filter</p>
            <button
              type="button"
              onClick={() => {
                setSearch("");
                setSelectedCategory("all");
                setSelectedSort("recent");
              }}
              className="text-xs font-bold text-[#0066FF] dark:text-[#3385FF] hover:underline cursor-pointer"
            >
              Reset filters & search
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
